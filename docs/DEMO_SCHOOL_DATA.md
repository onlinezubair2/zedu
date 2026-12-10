# Zedu School and College — demonstration dataset

This document describes the fictional Zedu School and College dataset and the
original 50-MCQ worked-examination integration. It is demonstration data only.

## Completion checklist

- [x] Verified worked-exam fixture built from the real scan pipeline
- [x] Demonstration-school data module (institution, staff, classes, subjects, syllabi)
- [x] Idempotent demonstration seeder with safe removal and manifest
- [x] ZSC monogram asset and PDF/institution branding
- [x] Settings UI for load / verify / remove
- [x] Demonstration-school self-tests including the 15-student reconciliation
- [x] `docs/DEMO_SCHOOL_DATA.md` and machine-readable manifest
- [x] Validation gates run

Run `npm run demo:verify-completion` to re-check every item against the files
and a fresh fake-IndexedDB seed. It prints 42 checks.

## What is created

| Area | Records |
|---|---|
| Institution | 1 — `DEMO-ZEDU-001`, Zedu School and College, Peshawar, 2026–27 |
| Branding | Original ZSC monogram at `public/assets/zedu-school-monogram.svg` |
| Users / staff | 10 users, 10 institution memberships (principal, 2 HODs, 7 teachers) |
| Teaching assignments | 20 class/subject assignments + 2 HOD coordination assignments |
| Classes | 2 — `ZSC-09-A` (Grade 9 / SSC-I) and `ZSC-10-A` (Grade 10 / SSC-II) |
| Students | 30 — exactly 15 in each class |
| Enrolments | 30 active class-scoped enrolments |
| Subjects | 10 secondary-school subject records |
| Syllabi | 20 class/subject syllabi, each with a published immutable version 1 |
| Examinations | 8 — the original worked exam + 7 demonstration examinations |
| Answer keys | 8 complete exam keys + 1 Quick Scan library copy of the original key |
| Question bank | Realistic sample questions tied to the demo syllabi |
| Results | 15 original worked-exam results + 105 synthetic demo results |
| Manifest | `docs/demo-zedu-manifest.json` and the stored `demo:zedu:manifest` setting |

IDs are deterministic. Every demo record carries `demo: true` and
`demoManifestId: "DEMO-ZEDU-001"`.

## How to load the dataset

1. Open **Settings**.
2. Find **Demonstration data**.
3. Choose **Load Zedu School and College**.
4. Confirm the prompt. The seeder reports each stage, writes a resumable manifest after every stage, then finishes with a toast.
5. Choose **Verify demonstration data** to read the actual database counts and confirm the original worked-exam fixture.

The seeder is idempotent. Running it again reconciles the existing demo records;
it does not create a second institution, class set, student set, exam set or
result set.

The seeder is **not** run at application startup.

## How to verify the population

- **Register → Classes**: two classes, 15 students each.
- **Register → Students / Register grid**: 30 students and 30 active enrolments.
- **Register → Subjects**: the ten `ZSC-SSC-*` demo subjects alongside any
  existing Pharm.D. catalogue records.
- **Teacher profile**: principal `Dr. Hamid Khan` plus institutions and teaching
  assignments.
- **Settings → Demonstrate data → Verify demonstration data**: actual counts for
  institution, staff, classes, 15+15 students, subjects, syllabi, assignments,
  exams and original results, plus the source-fixture status.
- **Exams**: eight demo examinations, each with a complete answer key.
- **Results**: select an exam to see its persisted results, grades and ranks.
- **Quick Scan / Scan**: the original exam key (`ZSC-KEY-ZSC-9-ORIG-50`) is
  available for the original source sheets.

Automated verification:

```powershell
node tests/demo-school-seed-selftest.js
npm run demo:build-fixture
npm run demo:verify-ui
```

- The self-test checks counts, relationships, published/immutable syllabi, key
  validity, idempotency, staged manifest, verification and scoped/edited-record
  removal.
- `demo:build-fixture` re-runs the real recognition pipeline over the original
  300-dpi PNG sheets and rewrites the committed verification fixture.
- `demo:verify-ui` loads the dataset from the real Settings UI, runs the Verify
  action, visits the register, subjects, teacher, exam, answer-key, results,
  analysis and Quick Scan screens, then removes the dataset and confirms the demo
  records are gone.
- `node scripts/inventory-worked-exam.mjs` writes
  `docs/generated/worked-exam-source-inventory.json` and
  `docs/generated/worked-exam-reconciliation.md`.

## Staff (fictional)

| Staff ID | Role | Name |
|---|---|---|
| ZSC-T001 | Principal | Dr. Hamid Khan |
| ZSC-T002 | Vice Principal | Mr. Salman Ahmad |
| ZSC-T003 | HOD Science | Ms. Ayesha Rahman |
| ZSC-T004 | Mathematics Teacher | Mr. Bilal Hussain |
| ZSC-T005 | Physics Teacher | Mr. Usman Ali |
| ZSC-T006 | Chemistry Teacher | Ms. Sana Iqbal |
| ZSC-T007 | Biology Teacher | Ms. Hira Shah |
| ZSC-T008 | English Teacher | Mr. Fahad Khan |
| ZSC-T009 | Urdu Teacher | Ms. Nadia Bibi |
| ZSC-T010 | Islamiat / Pakistan Studies Teacher | Mr. Imran Shah |

## How to identify demo records

- `demo === true`
- `demoManifestId === "DEMO-ZEDU-001"`
- Demo IDs start with `DEMO-`, `ZSC-` or map through the patterns in
  `docs/demo-zedu-manifest.json`.
- The institution has `provenance: "demonstration_data"` and
  `verificationStatus: "unverified"`.

## How to remove demo records safely

Choose **Settings → Demonstration data → Remove demonstration data**. Removal:

- reads the stored manifest and deletes only records listed there;
- deletes results, key sets, questions and exams belonging to demo exams;
- deletes demo classes, students, enrolments, subjects, syllabi, versions,
  assignments, memberships, staff users and the demo institution;
- restores the previous `teacher-primary` profile and legacy user row captured
  before seeding;
- does **not** perform a global IndexedDB reset;
- preserves unrelated students, classes, exams, scans and results;
- refuses silent removal when a demonstration record has been edited since
  seeding: the UI reports the edited-record count and asks for a second explicit
  confirmation before deleting only those demo records.

If the manifest is missing, removal does nothing rather than guessing. The
manifest records completed seed stages and a per-record fingerprint so removal
can distinguish an untouched demo row from a teacher-edited demo row.

## What is fictional

- The institution, staff names and Grade 10 students are fictional.
- Contact details use non-operational demonstration values
  (`0000-0000000`, `@example.com`, `@zedu.example`).
- The KPK Board-style chapter outlines are demonstration curriculum labels, not
  a reproduction of the current official syllabus. They are marked
  `KPK Board-style demonstration syllabus — not officially verified`.
- The seven non-original examinations, their keys and their synthetic results
  are fictional demonstration records.

## What is original

The **original 50-MCQ worked examination** comes from:

`Worked exam files/50 MCQs test pack`

- Answer key: `answer_key.xlsx` (50 questions, set `01`, TEST ID `001`).
- Ground truth: `expected_marks_ground_truth.csv` (15 students, 750 question positions: 702 answered and 48 blank).
- Sheets: 300-dpi PNG/PDF **digital renderings** generated from the ADM S50 template (`generate_sheets_zedu.py`); they are not camera photographs and cannot satisfy P2.10 print→photograph validation.

The source pack records a microbiology paper (`BS Micro / Sem 3`). For the
school demonstration it is mapped to Grade 9 Biology **without changing the
key, roll numbers, responses or marks**. This mapping is stated on the exam
record itself.

The original sheets are digital PDF/PNG renderings, not photographs of physical
paper. The verification therefore proves the digital-rendering pipeline; it does
not claim a physical print-and-photograph test.

## Original worked-exam reconciliation

`scripts/build-worked-exam-fixture.mjs` runs every sheet through the real
application pipeline:

`decodeSheet → QR → ADM reader → roll/TEST ID/SET → reads → scoring`

The committed evidence is `docs/generated/worked-exam-reconciliation.json`:

- 15/15 students decoded.
- 750/750 question positions compared, including blanks.
- 0 response mismatches.
- All rolls, marks and percentages match the supplied ground truth.
- All decoded sheets had zero review items.
- Source inventory: `docs/generated/worked-exam-source-inventory.json` (records `renderType: digital-render`, `physicalPrintPhotoCorpus: false`).
- Student-by-student table: `docs/generated/worked-exam-reconciliation.md`.

The seeder uses those verified reads, not a reconstruction from the ground
truth. The fixture's source and ground-truth hashes are recorded in
`docs/demo-zedu-manifest.json`.

## Result provenance

| Result group | Provenance |
|---|---|
| Original 50-MCQ exam | Genuine source ground truth, decoded by the real scan pipeline (`original-worked-exam-scan`) |
| Seven demo exams | Synthetic read patterns, explicitly marked `demo-synthetic`; no scanned images are claimed |

## Known limitations

- Question-paper DOCX generation remains a deferred/gated feature in the
  repository. The demo populates exams, keys and sample question-bank questions;
  it does not activate paper generation.
- The demo does not create authentication credentials. Local users are data
  partitions, not independently authenticated accounts.
- Grade 9 students keep their original five-digit source rolls in `roll` and
  `sourceRoll`; the record key `id` is the canonical six-digit form so existing
  register and enrolment conventions keep working.
- Grade 10 results and the seven demonstration exams are synthetic; they are
  clearly separated from the original fixture.
- The 30 enrolments are one active class-scoped enrolment per student, cycling
  across the class subject catalogue. The register therefore shows one status
  per student rather than ten subject rows per student.
