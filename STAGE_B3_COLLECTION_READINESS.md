# Stage B3 - P2.10 Physical-Corpus Collection Readiness

**Repository:** `onlinezubair2/zedu`  
**Stage:** B3 preparation for owner-controlled physical collection  
**Status:** Readiness plan only — no physical collection has been performed  
**Controlling sources:** `tests/corpus/P2.10_PROCEDURE.md`, `06-phase-2-sheet-recognition.md` §6.10, `DECISIONS.md` D-028, and the Stage B2/B2.1 implementation reports.

## 1. Purpose and boundary

Stage B3 obtains the real printed-sheet evidence required by P2.10. It is not a software-only test and cannot be completed with generated PDFs, synthetic fixtures, screenshots of digital sheets, or simulated camera captures.

The Stage B2/B2.1 procedure and validation gate are implemented and synthetically verified. This readiness plan does not change the OMR algorithm, thresholds, manifest contract, or pass criteria. It does not claim that P2.10 has passed.

**Collection is owner/institution controlled.** No participant-facing collection should begin until the owner has confirmed the external storage location and the institution's consent, access, retention, deletion, and backup arrangements. Do not place photographs, answer sheets, truth data, or a populated manifest in this repository or in a commit, issue, pull request, or chat.

## 2. Exact evidence requirement

Collect exactly 60 distinct real photographs:

| Cohort | Count | Required conditions |
|---|---:|---|
| Core | 40 | Five anonymised student codes × two phones × two lighting conditions × two writing instruments; every combination represented |
| Degraded photocopy | 10 | Ten photographs of printed-sheet photocopies produced by one and the same physical copier |
| Degraded tilted handheld | 10 | Ten handheld photographs tilted between 15° and 30°, exercising perspective/curl |
| **Total** | **60** | All rows independently labelled and adjudicated as required |

Across the core cohort, include at least two printers and two paper stocks. Record the actual printer and paper identifiers for each core photograph. The copier identifier is separate from the printer identifier.

A partial cohort is incomplete and remains **UNVERIFIED**. Do not reduce counts or substitute digital material.

## 3. Roles and separation of duties

Assign people before collection, using non-identifying internal codes in the manifest:

- **Collection coordinator:** controls the approved storage location, anonymised code allocation, and collection log.
- **Two independent labellers:** each records the answer truth independently, without seeing the other's labels.
- **Adjudicator:** a third person who resolves disagreements; must differ from both labellers.
- **Owner/institution approver:** confirms consent/privacy controls and accepts the final evidence package.

Distinct manifest identifiers are necessary but do not prove that people actually worked independently. The coordinator must preserve that separation operationally.

## 4. Pre-collection go/no-go checklist

Do not start photographing until every owner-controlled item below is confirmed.

- [ ] The institution/owner has approved the collection purpose and participant process.
- [ ] Required consent/notice has been approved and obtained before capturing participant work.
- [ ] The collection uses anonymised student codes that are not names, roll numbers, email addresses, or reversible identifiers in the corpus.
- [ ] A dedicated external corpus directory has been selected and is confirmed to be outside the repository checkout.
- [ ] Access is restricted to the authorised collection, labelling, and adjudication personnel.
- [ ] Retention duration and the event that starts the retention clock are documented.
- [ ] Deletion can be performed by anonymised student code, including source images and derived copies.
- [ ] Backup location, encryption/access controls, and backup deletion/expiry are documented.
- [ ] The owner has identified the two phones, two lighting conditions, two instruments, two printers, two paper stocks, and the one photocopier to be used.
- [ ] Two independent labellers and a distinct third-person adjudicator are available.
- [ ] The printed sheet/template and answer count have been checked before field collection.

If any item is unresolved, pause collection. This document does not decide institutional policy on the owner's behalf.

## 5. Core-cohort coverage matrix

Create one row for every combination below. Use anonymised student codes (for example, `S-A` through `S-E`) and stable, non-personal equipment labels (for example, `PHONE-1`, `LIGHT-1`, `PEN-BLACK`). These are examples, not mandatory identifiers.

| Student code | Phone | Lighting | Instrument | Required photograph |
|---|---|---|---|---|
| Each of 5 codes | Each of 2 phones | Each of 2 conditions | Each of 2 instruments | One unique real capture per combination |

This produces 5 × 2 × 2 × 2 = 40 core photographs. Record printer and paper-stock identifiers on each corresponding row, ensuring at least two distinct printers and two distinct paper stocks occur across the core set. Do not infer equipment metadata after collection.

## 6. Degraded cohorts

### 6.1 Photocopy cohort

- Produce ten photocopies of printed sheets using one physical copier.
- Assign one stable, non-personal copier identifier and record exactly that same identifier on all ten `degraded-photocopy` rows.
- Record the printer field separately as required by the manifest; printer identity does not replace copier identity.
- Photograph the physical photocopies. Do not submit a scan of the photocopy or a digital re-render as a substitute.

### 6.2 Tilted handheld cohort

- Capture ten real handheld photographs.
- Each capture must exercise a 15°–30° tilt and the intended perspective/curl degradation.
- Record the real phone, lighting, instrument, printer, paper, operating-system, and capture-path metadata applicable to the source sheet/capture. Do not fabricate unknown metadata.

## 7. Manifest and labelling contract

The external directory must contain `manifest.csv` plus the 60 source image files. Use the exact column order below:

```csv
file,sha256,category,studentId,phone,os,lighting,instrument,printer,paper,copier,capturePath,labellerA,labellerB,labellerATruth,labellerBTruth,adjudicator,adjudicatedTruth
```

Allowed category values:

- `core`
- `degraded-photocopy`
- `degraded-tilted`

For every row:

1. Use a relative image filename ending in JPG/JPEG/PNG.
2. Compute lowercase SHA-256 from the final image bytes after capture/export; do not type or estimate it.
3. Record required device, lighting, instrument, printer, paper, capture-path, labeller, and truth metadata.
4. Have labeller A and labeller B label independently.
5. If the two truth strings differ, obtain a third-person adjudication and record that person's identifier and final truth.
6. If the two labellers agree, `adjudicatedTruth` must equal their agreed truth.
7. Use `-` for an unattempted answer and comma-separated option letters in the answer string; answer count must match the sheet template.
8. For photocopies, populate `copier` on every row with the same single identifier. Leave it blank for other categories unless the procedure specifies otherwise.

Do not add names, roll numbers, faces, email addresses, telephone numbers, or other identifying metadata to the manifest or filenames. Keep any separately required consent record outside the corpus and under the institution's approved controls.

## 8. External storage and validation

Set the corpus directory only after choosing and approving its location. It must resolve outside the repository checkout, including after symlink resolution.

From the project root, the owner/operator runs one of:

```powershell
$env:ZEDU_CORPUS_DIR = '<approved-outside-repository-path>'
npm run corpus-gate
```

or:

```powershell
npm run corpus-gate -- --corpus '<approved-outside-repository-path>'
```

The gate must validate the complete manifest, 60 files, category counts, core coverage, printer/paper diversity, single-copier rule, labels/adjudication, relative paths, and SHA-256 checksums before recognition measurement. A missing configuration or invalid corpus is expected to fail closed. Do not bypass the gate or weaken its requirements to obtain a PASS.

## 9. Acceptance evidence and stop conditions

P2.10 is eligible to pass only when:

- the complete, valid 40-core + 20-degraded physical corpus is present;
- all coverage, metadata, labelling, adjudication, checksum, external-storage, and single-copier checks pass;
- measured per-mark accuracy is at least 98%;
- silent-error rate among auto-accepted marks is at most 0.5%; and
- review-route rate is reported, including per-category reporting.

Stop and classify the result as **UNVERIFIED** if the corpus is incomplete, any required metadata is unknown, the storage path is unsafe, a label disagreement is unresolved, the copier identity differs, or the physical origin of an image cannot be established. A high accuracy figure cannot override a failed corpus contract.

## 10. Stage B3 execution record

Complete this section only from actual owner/operator evidence.

| Record | Value |
|---|---|
| Owner approval date | Pending |
| Consent/privacy approval reference (stored outside repo) | Pending |
| Approved external storage location (do not publish path here) | Pending |
| Collection start / completion | Not started |
| Physical photographs received | 0 / 60 |
| Manifest validation | Not run against a real corpus |
| Recognition measurement | Not run |
| P2.10 conclusion | UNVERIFIED / NOT STARTED |

## 11. Scope guard

Stage B3 does not authorise or include P0.8, P3.5 calibration changes, P4.3 remediation, Phase 5, multi-institution work, Zedeco integration, or release sign-off. P3.5 remains blocked until valid P2.10 physical evidence exists and is reviewed.

**Current conclusion:** readiness plan prepared; physical collection and real-corpus measurement remain outstanding.
