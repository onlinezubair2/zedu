# Zedu School and College — demonstration dataset

This document describes the fictional Zedu School and College dataset and the
original 50-MCQ worked-examination integration. It is demonstration data only.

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
3. Choose **Load / update Zedu demonstration data**.
4. Confirm the prompt. The seeder reports each stage and finishes with a toast.

The seeder is idempotent. Running it again reconciles the existing demo records;
it does not create a second institution, class set, student set, exam set or
result set.

The seeder is **not** run at application startup.

## How to verify the population

- **Register → Classes**: two classes, 15 students each.
- **Register → Students / Register grid**: 30 students and 30 active enrolments.
- **Register → Subjects**: the ten `ZSC-SSC-*` demo subjects alongside any
  existing Pharm.D. catalogue records.
- **Teacher profile**: principal `Muhammad Haris` plus institutions and teaching
  assignments.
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
  validity, idempotency and scoped removal.
- `demo:build-fixture` re-runs the real recognition pipeline over the original
  300-dpi PNG sheets and rewrites the committed verification fixture.
- `demo:verify-ui` loads the dataset from the real Settings UI, visits the
  register, subjects, teacher, exam, answer-key, results and Quick Scan screens,
  then removes the dataset and confirms the demo records are gone.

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
- preserves unrelated students, classes, exams, scans and results.

If the manifest is missing, removal does nothing rather than guessing.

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
- Ground truth: `expected_marks_ground_truth.csv` (15 students, 750 responses).
- Sheets: the 300-dpi PNG/PDF renderings of the supplied bubble sheets.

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
- 750/750 question responses compared.
- 0 response mismatches.
- All rolls, marks and percentages match the supplied ground truth.
- All decoded sheets had zero review items.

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
