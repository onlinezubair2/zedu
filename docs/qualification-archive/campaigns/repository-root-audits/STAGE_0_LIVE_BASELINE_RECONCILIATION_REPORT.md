# STAGE 0 — Live Baseline Reconciliation Report

- **Programme:** Zedu Maturity Closure
- **Governing document:** `ZEDU_MATURITY_DIRECTIVES_v1.md` (**not present in the repository**)
- **Repository:** `onlinezubair2/zedu`
- **Local root:** `D:\REA cloned apps\evalBee v2`
- **Branch:** `main`
- **Firebase project:** `zedeco` (`zedu`)
- **Hosting URL:** `https://zedeco.web.app`
- **Mode:** strict read-only inspection; only this report was created
- **Inspection timestamp:** `2026-12-15T00:07:19+05:00` (read-only window through ~00:12)
- **Stage 0 exit decision:** **SATISFIED for the live repository baseline; Stage 2 is BLOCKED by the missing governing document**

Evidence labels used below: **VERIFIED**, **INFERENCE**, **UNKNOWN**, **CONFLICT**.

---

## 1. Inspection timestamp

`Get-Date -Format o` returned `2026-12-15T00:07:19.1271559+05:00`. The remaining
inspection was read-only. No project file was edited, staged, committed, deleted,
moved, renamed or reset. This report is the only newly created file.

---

## 2. Verified repository and Git baseline

| Item | Finding | Evidence | Class |
|---|---|---|---|
| Repository root | `D:\REA cloned apps\evalBee v2` | working directory / `git` | VERIFIED |
| Remote | `https://github.com/onlinezubair2/zedu.git` | `git remote -v` | VERIFIED |
| Branch | `main` | `git branch --show-current` | VERIFIED |
| Local HEAD | `d7a5ebff1bd004b2481164375dcff4b3953c75d9` | `git rev-parse HEAD` | VERIFIED |
| `origin/main` | `d7a5ebff1bd004b2481164375dcff4b3953c75d9` | `git rev-parse origin/main` | VERIFIED |
| Live remote | same SHA | `git ls-remote origin main` | VERIFIED |
| Ahead / behind | `0 / 0` | `git rev-list --left-right --count origin/main...HEAD` | VERIFIED |
| Staged changes | none | `git diff --cached --name-status` | VERIFIED |
| Tracked modifications | none | `git status --porcelain=v1` — only `??` entries | VERIFIED |
| Untracked entries | 6 pre-existing local-only paths | `git status --porcelain=v1` | VERIFIED |
| Tags | none | `git tag --list` | VERIFIED |
| Working tree | clean for tracked files; local-only untracked preserved | `git status --porcelain=v1` | VERIFIED |

**Current history (newest first):**

| Commit | Date | Subject |
|---|---|---|
| `d7a5ebf` | 2026-12-15 00:02 +05 | `docs: finalize Firebase deployment report` |
| `9134c45` | 2026-12-15 00:01 +05 | `docs: record Firebase Hosting deployment of Zedu` |
| `56a358d` | 2026-12-14 23:36 +05 | `style: finalize handover report EOF` |
| `3ed0e40` | 2026-12-14 23:36 +05 | `docs: record handover push to origin/main` |
| `fa289da` | 2026-12-14 23:34 +05 | `style: trim trailing blank lines in handover logs` |
| `f4bab7f` | 2026-12-14 23:33 +05 | `docs: record handover commit and fix report whitespace` |
| `8d75b68` | 2026-12-14 23:29 +05 | `feat(delivery): complete P4.3-C; docs: record maturity state and prepare Firebase hosting` |
| `90a2992` | 2026-12-14 05:13 +05 | `docs(p2.10): record licence audit re-verification` |

---

## 3. Local-versus-remote comparison

- Local `main` and `origin/main` are the **same commit** (`d7a5ebf`).
- The live remote (`git ls-remote`) reports the same SHA.
- Ahead/behind is **0 / 0**; the branch is neither ahead, behind nor diverged.
- No fetch/pull/reset/rebase/clean/stash/checkout was performed.
- `git status --porcelain` shows **no tracked changes**; the only entries are the
  six pre-existing untracked local-only paths.

**VERIFIED:** the tracked working tree is clean and synchronized at `d7a5ebf`.

---

## 4. Tracked, untracked and ignored-work preservation

### 4.1 Untracked local-only material (preserved; not staged or modified)

| Path | Type | Size / count | Class |
|---|---|---|---|
| `Worked exam files/` | directory | 37 files, 15,226,673 bytes | VERIFIED |
| `SESSION-2026-12-08.md` | file | 3,361 bytes | VERIFIED |
| `zedeco-review-bundle.md` | file | 419,542 bytes | VERIFIED |
| `zedeco-review-part1.md` | file | 150,752 bytes | VERIFIED |
| `zedeco-review-part2.md` | file | 183,251 bytes | VERIFIED |
| `zedeco-review-part3.md` | file | 89,986 bytes | VERIFIED |

These remain exactly as found. No request to delete, move, rename, overwrite,
stage or commit them was acted on.

### 4.2 Ignored local artifacts (preserved)

`git status --ignored` reports, among others:

- `dist/`, `node_modules/`, `.firebase/`, `.audit-output/`
- `tmp-adm/`, `tmp-adm-latest/`, `tests/fixture-factory/output/`
- `Tempgit-cred-store.txt` (credential store; contents not read)
- `EVALBEE_V2_TEACHER_ACADEMIC_INTEGRATION_SPEC.json`,
  `Project Context files.zip`, `QuickScan_Decoder_Verification_Report.txt`
- `smoke5.mjs`, `vitedev.log`, `vit.out`, scratch/test scripts

`.firebase/` is the Firebase CLI cache and is now ignored by `.gitignore`
(`.gitignore:78`). `tests/corpus/manifest.csv` is ignored and **absent**;
`tests/corpus/images/` is present but contains **0 files**; `records/` is an empty
directory. `ZEDU_CORPUS_DIR` is **not set**.

**VERIFIED:** no local-only material was altered; ignored artifacts are preserved.

---

## 5. Current project-document inventory

### 5.1 Present and current/authoritative

| Document | Role | Class |
|---|---|---|
| `PROGRESS.md` | controlling status tracker (single source for status) | VERIFIED |
| `DECISIONS.md` | append-only decision log; latest **D-089** | VERIFIED |
| `Work_Log.md` | append-only engineering log; latest **Session 93** | VERIFIED |
| `docs/CHECKS.md` | validation/check log | VERIFIED |
| `docs/limitations.md` | scope and verification boundaries | VERIFIED |
| `01`–`03`, `04`–`09` | programme/phase specifications; Phase 0–5 files present | VERIFIED |
| `10`–`13`, `appendix-a`–`c` | roadmap, risks, metrics, remediation, parameters | VERIFIED |
| `TEMPORARY_BRIDGE_HANDOVER_REPORT.md` | Firebase bridge/deployment record | VERIFIED |
| `STAGE_D1_P0_8_REAL_DEVICE_SPIKE_REPORT.md` | P0.8 preparation record (superseded by owner-workflow report for workflow/licence disposition) | VERIFIED |
| `STAGE_D1_P0_8_OWNER_WORKFLOW_REPORT.md` | P0.8 owner workflow and D-020 refinement | VERIFIED |
| `STAGE_P4_3_C_STUDENT_RESULT_DELIVERY_COMPLETION_REPORT.md` | P4.3-C completion evidence | VERIFIED |
| `STAGE_B3_14_FINAL_ZEDU_MATURITY_RECONCILIATION_REPORT.md` | B3.14 reconciliation baseline | VERIFIED |
| `ZEDU_MATURITY_CLOSURE_ROADMAP.md` | dependency/closure roadmap | VERIFIED |
| `firebase.json`, `.firebaserc` | prepared/deployed Hosting config | VERIFIED |

### 5.2 Missing or historical

| Document | Finding | Class |
|---|---|---|
| `ZEDU_MATURITY_DIRECTIVES_v1.md` | **MISSING** from the repository root and file listing. The governing master document cannot be inspected. | UNKNOWN / CONFLICT |
| `PROJECT_AUDIT_STAGE0.md` | Present but **historical** (11/12/26 baseline); records old counts and conflicts (P4.3 open, P0.8 not started, 84 suites/4,233, 64 SW files). It says “Stage 1 owner answers pending,” although later records record Stage 1.2/Stage A completion. | CONFLICT (historical vs current) |
| `STAGE_0_LIVE_BASELINE_RECONCILIATION_REPORT.md` | Did not exist before this report; created now. | VERIFIED |

**VERIFIED current status snapshot:** `PROGRESS.md` records P4.3-C complete,
P0.8 prepared/CONDITIONAL, D-020 RETAIN_CONDITIONAL, no milestone passed, no
release, and the temporary bridge deployed.

---

## 6. Temporary bridge commits and deployment reconciliation

### 6.1 Commit reconciliation

All seven reported commits are **ancestors of `main`** (`git merge-base
--is-ancestor` returns success for each; `git branch --contains` shows `* main`):

| Commit | Reconciliation |
|---|---|
| `8d75b68` | Main handover commit: P4.3-C source/tests, maturity reports, `firebase.json`/`.firebaserc`, context updates. **On `main`.** |
| `f4bab7f` | Handover/documentation record and whitespace fixes; adds the bridge report. **On `main`.** |
| `fa289da` | Whitespace-only handover-log cleanup. **On `main`.** |
| `3ed0e40` | Records handover push to `origin/main`. **On `main`.** |
| `56a358d` | Final EOF cleanup. **On `main`.** |
| `9134c45` | Records the Firebase Hosting deployment; updates docs and `.gitignore`. **On `main`.** |
| `d7a5ebf` | Final deployment-report accuracy commit (current HEAD). **On `main`.** |

**VERIFIED:** no listed commit is missing, unmerged or on another branch. HEAD is
`d7a5ebf`; no later commit exists.

### 6.2 Deployment evidence

| Item | Finding | Evidence | Class |
|---|---|---|---|
| Account | `onlinezubair2@gmail.com` | committed bridge report | VERIFIED BY RECORD |
| Project | `zedu` / `zedeco` / `318916441985` | committed report; `.firebaserc` default `zedeco` | VERIFIED BY RECORD / VERIFIED (config) |
| Hosting site | `zedeco` | committed report | VERIFIED BY RECORD |
| Deployment | `firebase deploy --only hosting --project zedeco`; 130 files; release complete | committed bridge report | VERIFIED BY RECORD |
| Live URL | `https://zedeco.web.app` / `https://zedeco.firebaseapp.com` | HTTP GET now returns **200**, title `Zedu` | VERIFIED |
| Root/routes | `/`, `/results`, `/settings`, `/scan` return 200 (SPA shell) | HTTP checks | VERIFIED |
| Manifest / SW | `/manifest.json` 200 (`no-cache`); `/sw.js` 200 (`no-cache`) | HTTP checks | VERIFIED |
| Existing content safety | `mcqs-exam` not touched; pre-deploy `zedeco` URLs 404 | committed report | VERIFIED BY RECORD |
| Cloud services | Hosting only; no Firestore/Auth/Storage/Functions/analytics | committed report; no config for them | VERIFIED BY RECORD |
| Real mobile | iOS Safari / Android Chrome **NOT TESTED** | committed report explicitly states this | VERIFIED (absence recorded) |
| Automated Chromium | mobile-viewport, SW, offline reload, local IndexedDB | committed deployment report | VERIFIED BY RECORD |
| IndexedDB independence | desktop and mobile stores independent; no sync | architecture/report | INFERENCE (architectural) |

**Minor deployment observation — CONFLICT:** `firebase.json` sets
`Cache-Control: no-cache` for `/index.html` and `/sw.js`; live `/sw.js` and
`/manifest.json` are `no-cache`, but `/` is served with `max-age=3600` (the
`/index.html` header rule does not apply to the rewritten root). This is a
deployment-configuration observation, not a maturity blocker.

---

## 7. Updated evidence-based blocker classifications

| Area | Classification | Evidence | Class |
|---|---|---|---|
| **P0.8** | **CONDITIONAL** — experiment prepared; C1–C3 NOT RUN, C4 CONDITIONAL, C5 recorded | `PROGRESS.md:189` board; P0.8 checklist; external `results.md`; `originals/` 0 files; licence disposition RETAIN_CONDITIONAL | VERIFIED |
| **D-020** | **RETAIN_CONDITIONAL** — runtime build clear of AForge POSIT; source package carries AForge.NET LGPL-3.0 notice; source/legal review pending | external `licence-audit.json` disposition; `licence-audit.md`; D-089 | VERIFIED |
| **P2.10** | **BLOCKED / NOT STARTED** — no physical corpus; all OD-01..OD-13 `OPEN`; release checklist `BLOCKED` | `tests/corpus/P2.10_OWNER_DECISIONS.md` (13 OPEN, 0 approved); `P2.10_COLLECTION_RELEASE_CHECKLIST.md`; `ZEDU_CORPUS_DIR` unset; `manifest.csv` absent; `images/` empty | VERIFIED |
| **P3.5** | **IN PROGRESS / BLOCKED** — depends on P2.10; no calibration/release evidence | `PROGRESS.md:210`; roadmap D4; no corpus numbers | VERIFIED |
| **P4.3** | **DONE (P4.3-C)** — board/checklist all ticked; committed source and tests; report claims PASS | `PROGRESS.md:214`, P4.3 checklist; `STAGE_P4_3_C...md`; `git ls-files` includes delivery/share/relay modules and tests | VERIFIED BY RECORD / source presence; tests not re-executed in this read-only pass |
| **P4.5** | **ACCEPTED CONNECTED-STAGE SCOPE** — do not reopen | `PROGRESS.md:216`; D-086; accepted 11/12/26 | VERIFIED |
| **Phase 5** | **NOT STARTED / DEFERRED** | `PROGRESS.md:217-223`; Phase 5 spec present, no implementation | VERIFIED |
| **M0–M5** | **None formally passed**; M3/M4/M5 blocked/partial | `PROGRESS.md:745-750`; milestone note; no tags | VERIFIED |
| **Release** | **None shipped**; no v1.0/v1.1/v1.2 | `PROGRESS.md:74`; `git tag --list` empty | VERIFIED |
| **Firebase bridge** | **DEPLOYED** (temporary operational activity; not a product release) | live URL 200; committed deployment report | VERIFIED |

**P4.3 caution:** this reconciliation did not re-run the P4.3-C suites. The
“DONE” classification is supported by the committed implementation, the completed
checklist and the dated P4.3-C report; it is not a re-execution result. Real mobile
share-sheet and a real institution endpoint remain outside repository coverage.

**P0.8 caution:** the synthetic self-check and owner workflow validation are not
physical evidence. `originals/` is empty; no real-device criterion is met.

---

## 8. Differences from the governing baseline

### 8.1 Against `ZEDU_MATURITY_DIRECTIVES_v1.md`

**UNKNOWN / CONFLICT:** the governing document is absent from the repository.
Its baseline, required stage sequence and acceptance criteria cannot be compared
against the current state. This is a documentary blocker for Stage 2, not a defect
in the deployed application.

### 8.2 Against the historical `PROJECT_AUDIT_STAGE0.md` (11/12/26)

| Historical baseline | Current state | Difference |
|---|---|---|
| HEAD `4aa2223` | `d7a5ebf` | 7+ later commits; history advanced |
| 84 suites / 4,233 assertions | 95 suites / 5,058 assertions (recorded) | +11 suites / +825 assertions |
| 64 SW files / ~3,045 KB | 66 SW files / 3,066 KB (P4.3-C/deployment record) | +2 files; build row in `docs/CHECKS.md` is stale at 64/3,045 (CONFLICT) |
| P0.8 not started | Prepared / CONDITIONAL | advanced, not complete |
| P4.3 conflict open | P4.3 done (P4.3-C) | resolved by later work |
| D-020 unresolved/AForge text | RETAIN_CONDITIONAL | refined disposition; source/legal review pending |
| No Firebase deployment | Hosting live at `https://zedeco.web.app` | temporary bridge deployed |
| 13 modified tracked files | 0 modified tracked files | clean tracked tree |
| Stage 1 answers pending | Stage 1.2/Stage A recorded complete | historical file stale |

**CONFLICT:** `PROJECT_AUDIT_STAGE0.md` is a historical baseline and is now stale
relative to `PROGRESS.md` and the later reports. It should be read as history, not
as current status. It was not modified.

---

## 9. Unresolved conflicts and unknowns

1. **Governing document missing — UNKNOWN/CONFLICT.** `ZEDU_MATURITY_DIRECTIVES_v1.md`
   is not present; Stage 2 cannot be compared to its baseline.
2. **Build-count documentary conflict — CONFLICT (minor).** `docs/CHECKS.md:17`
   records 64 SW files / ~3,045 KB; `docs/CHECKS.md:27`, `PROGRESS.md`, and the
   P4.3-C/deployment reports record 66 SW files / 3,066 KB. No status impact.
3. **Historical audit stale — CONFLICT (historical).** `PROJECT_AUDIT_STAGE0.md`
   still lists resolved conflicts (P4.3, P0.8, counts). It is explicitly a
   historical baseline; current `PROGRESS.md` wins for status.
4. **Timestamp wording — minor CONFLICT.** `PROGRESS.md` “Last updated 14/12/26”
   while HEAD/deployment commits are timestamped 2026-12-15 00:01–00:02 +05. The
   session entries use 14/12; no status impact.
5. **Root cache header — CONFLICT (deployment).** Live `/` is `max-age=3600`
   while `firebase.json` intends `no-cache` for `/index.html`; `/sw.js` and
   `/manifest.json` are correctly `no-cache`.
6. **Real-device evidence absent — UNKNOWN.** P0.8 C1–C3 and real iOS/Android
   PWA/mobile checks remain NOT RUN. Automated Chromium checks are not real-device
   validation.
7. **Physical corpus absent — VERIFIED absent.** All P2.10 ODs are OPEN; release
   is BLOCKED; no external corpus is configured.
8. **D-020 source/legal question — UNKNOWN.** Specialist legal interpretation and
   source-distribution treatment remain unresolved; runtime build is clear of
   AForge POSIT.
9. **Firebase CLI identity not re-queried — VERIFIED BY RECORD.** This read-only
   pass did not run `firebase` CLI commands; the account/project identity is from
   the committed deployment report plus `.firebaserc`, while the live URL was
   independently verified by HTTP.
10. **P4.3 not re-executed — INFERENCE by record.** The current source/tests are
    committed; the PASS is from the dated report, not a fresh test run.
11. **Pre-existing CSP meta observation — UNKNOWN/limitation.** The HTML
    `content-security-policy` is declared with `name` rather than `http-equiv`, so
    it is not enforced by browsers. This is outside the read-only baseline scope
    and was not changed.

No secrets, credentials, personal data or photographs were read from tracked
files or copied into this report. The ignored credential store was not opened.

---

## 10. Stage 0 exit decision

**STAGE 0 EXIT: SATISFIED for the live repository/Git/deployment baseline;
CONDITIONAL for programme resumption because the governing document is missing.**

Why satisfied:

- Local `main` and `origin/main` are identical at `d7a5ebf`; ahead/behind `0/0`.
- The tracked tree is clean; all pre-existing untracked/ignored material is preserved.
- All seven reported bridge commits are verified ancestors of `main`.
- The Firebase Hosting deployment is live and returns 200 at the recorded URL;
  real mobile remains explicitly NOT RUN.
- The maturity blockers are independently reconciled to the current records:
  P0.8 CONDITIONAL, D-020 RETAIN_CONDITIONAL, P2.10 blocked, P3.5 blocked,
  P4.3 done by record, P4.5 accepted scope, Phase 5 not started, no release.

Why Stage 2 is blocked:

- `ZEDU_MATURITY_DIRECTIVES_v1.md` is absent, so the Stage 2 comparison cannot be
  made against the governing baseline. The missing document is the only
  programme-level blocker identified by this Stage 0 pass.

**Recommended single next activity:** provide/confirm the authoritative
`ZEDU_MATURITY_DIRECTIVES_v1.md` in the repository (or confirm its authoritative
location) before Stage 2. Do not start Stage 2, modify code, change Firebase
configuration, or commit/push in this pass.

---

*Report created read-only. No existing project file was modified.*
