# Phase 5 — External Education Dataset Assessment

**Integration plan reference:** `EVALBEE_V2_TEACHER_ACADEMIC_INTEGRATION_PLAN.md` §11, §12 (Phase 5), §17.
**Assessed candidate:** `zedu_education_master_dataset_v3.json` (release 3.0.0, generated 2026-12-01).
**Assessment tool:** `npm run assess-dataset` → `scripts/assess-education-dataset.mjs` (deterministic, read-only).
**Status:** ASSESSED — **decision: DO NOT IMPORT** (see §4). No dataset content has been imported into the application.

---

## 1. What was inspected

- The exact candidate file (2.25 MB JSON), its structure and top-level schema.
- `EDUCATION_DATASET_REPORT.md` and `EDUCATION_SEARCH_UX_SPEC_v3.md` shipped alongside it.
- The application's own catalogue `src/data/pharmd_courses_by_semester.json` for scope comparison.

## 2. Measured structure

| Item | Value |
|---|---|
| Schema / release | 3.0.0 / 3.0.0 (2026-12-01) |
| Primary scope | Pakistan (PK) and India (IN) |
| Boards | 76 (PK 35, IN 41) |
| Sources | 33 |
| Subject registry | 62 |
| Taxonomy nodes | 768 |
| Search records | 768 |
| Grade aliases / board aliases | 46 / 288 |
| Embedded compatibility | v2 taxonomy, v2 index, v2 tests, v1 progressive flow |

The document embeds a self-describing `progressiveSearch` contract and `testSuites` (95 legacy ranking tests + 12 progressive-selector acceptance tests) — useful as a reference for selector behaviour, not as app code.

## 3. Integrity findings

| Check | Result |
|---|---|
| Duplicate board ids | 0 |
| Duplicate search-record ids | 0 |
| Duplicate taxonomy node ids | 0 |
| Unresolved board `sourceIds` | 0 |
| **Unresolved `subjectRef`** | **32 distinct refs across 65 search records** |

The 32 unresolved `subjectRef` values (e.g. `education`, `health-science`, `commerce`, language-combination slugs) are referenced by search records but are absent from the 62-entry subject registry. This is a **referential integrity defect** in the candidate: a consumer that resolves `subjectRef` → subject record would hit 65 dangling references.

## 4. Relevance findings

| Check | Result |
|---|---|
| App catalogue | 64 Pharm.D. semester courses (higher education) |
| Dataset subject registry | 62 school-level subjects (classes/boards/streams) |
| Subject name overlap | **0 of 64** |

The dataset is a **Pakistan/India school and board taxonomy** (Primary, Middle, Matric, Intermediate, Cambridge, etc.). The application's catalogue is a **Pharm.D. professional degree** catalogue. There is effectively no subject overlap, and the dataset's board/grade model does not describe university semesters. It is useful as a *reference for a school/board selector*, not as a source for the current pharmacy catalogue.

## 5. Licence / provenance findings (plan §11)

- **No licence or redistribution wording exists anywhere in the dataset JSON** (word-boundary scan for licence/CC/MIT/Apache/public-domain/redistribution terms returns zero hits; earlier "committee/commit" substring hits were false positives).
- Provenance is partially documented via `release.baseDataset: "User-uploaded zedu coursed data.zip"` and per-record `sourceIds`, but the **redistribution basis is unstated**.
- Plan §11 requires the licence and redistribution permissions to be validated before import. That gate is **not met**.

## 6. Decision

**DO NOT IMPORT.**

Reasons (each independently sufficient per the plan):

1. **Relevance:** 0/64 subject-name overlap; the dataset describes school boards/grades, the app catalogue describes a pharmacy degree.
2. **Integrity:** 32 unresolved `subjectRef` references (65 records) would be dangling on import.
3. **Licence:** no licence/redistribution evidence; plan §11 forbids import until established.

## 7. Allowed future uses (no import)

The dataset may still be consulted as a **design reference** for the academic search experience (keyboard model, progressive narrowing, "suggested default is not an auto-commit" rule), consistent with the already-shipped `academic-search.js` + `academic-autocomplete.js` behaviour. No dataset records are copied into the application.

## 8. Conditions to revisit

Re-assessment (and possible partial import) would require:

1. Explicit licence + redistribution permission for the exact file.
2. Repair of the 32 unresolved `subjectRef` targets (or a documented resolution map).
3. A concrete requirement whose scope the dataset actually matches (e.g. a school/board selector), reviewed as its own approved change with a dedicated import + rollback test.

Run `npm run assess-dataset` to reproduce every number in this report.
