# evalBee v2 — Teacher & Academic Context Integration Plan

**Document type:** Integration design and implementation specification  
**Project:** evalBee v2  
**Project root:** `D:\REA cloned apps\evalBee v2`  
**Status:** Proposed — design prepared; application implementation not started  
**Scope:** Teacher profile, institutions, teaching assignments, academic context, reusable exam defaults, contextual search and selection.

---

## 1. Purpose

Integrate a reusable teacher and academic-context system into the existing evalBee v2 application.

This is an extension of the existing application, not a replacement OMR product and not a new application.

The system should allow a teacher to maintain their professional profile, work across multiple institutions, define teaching assignments, and reuse verified academic context while creating examinations.

The integration must preserve the existing local-first architecture, student register, exam records, answer-key workflow, OMR sheet generation, scanning, scoring, results, reports, and historical records.

## 2. Governing principles

1. Extend existing functionality before creating new functionality.
2. Reuse existing teacher, subject, semester, class, student, enrolment, exam, and settings structures wherever appropriate.
3. Keep teacher information separate from student information.
4. Keep teacher defaults separate from examination-specific data.
5. Preserve existing records and their historical meaning.
6. Never silently overwrite a teacher's explicitly entered examination values.
7. Never let changes to a teacher profile or assignment rewrite historical examination context.
8. Keep the application local-first and usable offline.
9. Use the existing ES-module, controller, IndexedDB, routing, and i18n architecture.
10. Use additive, versioned migrations and preserve backup compatibility.
11. Keep reference data, institution-provided data, and teacher-entered data distinguishable.
12. Do not change OMR recognition, sheet geometry, scoring, or result algorithms as part of this integration.

## 3. Verified current application architecture

### 3.1 Technology and structure

The inspected project uses:

- Vanilla JavaScript ES modules.
- Vite.
- IndexedDB.
- Two application databases.
- A central application controller in `src/app.js`.
- Lazy-loaded routes in `src/routes/index.js`.
- A shared `View` base class and DOM-based UI.
- Existing i18n utilities and English translation catalogue.
- Vitest, self-test suites, Playwright, and npm quality gates.

No new framework or runtime dependency is required for the proposed integration.

### 3.2 Existing databases

**EvalBeeRecords**

Existing stores:

- `teacher`
- `sessions`
- `subjects`
- `templates`
- `classes`
- `students`
- `enrolments`
- `links`

The current database version is 2.

The teacher store currently uses `id` as its key path. `putTeacher()` defaults to `teacher-primary`.

**EvalBeeClone**

Existing stores:

- `settings`
- `classes`
- `exams`
- `keySets`
- `results`
- `sheetImages`
- `reviewCrops`

The current database version is 1.

Exam records are stored here. The existing exam form saves `name`, `maxMarks`, `classId`, and `createdAt`.

The two databases must remain separate. Teacher, institution, and assignment information belongs in EvalBeeRecords. Examination snapshots belong in EvalBeeClone exam records.

### 3.3 Existing teacher and student functionality

The existing teacher store is present, but the current seed creates a generic record:

`{ name: 'Programme Coordinator', role: 'teacher' }`

This is not a complete teacher profile.

The existing `src/views/register/profile-view.js` is explicitly a **student profile**. It loads a student by roll number and displays enrolments.

It must not be repurposed or renamed as the teacher profile.

### 3.4 Existing academic catalogue

The existing catalogue is:

`src/data/pharmd_courses_by_semester.json`

It currently represents eight semesters and 64 subjects.

The catalogue loader supports a pluggable semester/course structure. The normalized subject records contain a code, name, credits, and semester number.

The default catalogue is treated as read-only reference data. The application seeds subjects and sessions into EvalBeeRecords.

The integration must preserve this model and must not assume that every institution, country, board, or qualification follows the same semester structure.

### 3.5 Existing exam workflow

The existing exam form is:

`src/views/exams/exam-form-view.js`

It currently provides:

- Exam name.
- Total marks.
- Class ID.

The class field is currently free text.

The existing routes include exam creation, editing, detail, answer-key management, and results.

The current exam form should be extended rather than replaced with an unrelated exam-creation subsystem.

### 3.6 Search and reusable UI

`src/services/corner-search.js` is an OMR corner-square detection service. It is not a text-search or autocomplete service.

The inspected source did not reveal an existing reusable academic autocomplete component.

A small, reusable academic search/select component will therefore be designed, using the existing DOM and UI conventions.

### 3.7 Architecture and project status

The inspected project has a migration runner, controller-mediated mutations, a backup module, and existing automated validation infrastructure.

`PROGRESS.md` identifies itself as the source of truth for implementation status. `plan/` is authoritative for the existing programme specification.

The inspected progress snapshot identifies P2.4 as the next OMR work item. This integration is a separately proposed feature and must not silently rewrite the existing programme board or claim that existing OMR work is complete.

The repository inspection reported no Git repository. The user has separately indicated that the original application has been backed up. A fresh implementation checkpoint is still required before source changes.

---

## 4. Feature gap analysis

| Area | Existing state | Integration requirement |
|---|---|---|
| Teacher profile | Basic teacher store and generic seed record | Reusable editable teacher profile |
| Student profile | Existing and functional | Preserve without repurposing |
| Institutions | No dedicated institution store verified | Support multiple institutions |
| Teaching assignments | No dedicated assignment store verified | Link teacher, institution, and academic context |
| Subjects | Existing catalogue and records | Reuse canonical subjects; allow clearly identified custom assignment values |
| Semesters | Existing sessions and semester numbers | Reuse where compatible; do not impose on every education system |
| Classes | Existing register classes | Reuse existing class records; do not create duplicate class entities |
| Board / authority | No dedicated selector or master store verified | Flexible contextual value with provenance |
| Grade / level | Not verified as a dedicated academic entity | Flexible contextual value |
| Stream | Not verified | Optional contextual value |
| Academic year | Existing session cycle labels | Reuse when compatible; support other academic-year formats |
| Curriculum / syllabus | Not verified as a dedicated entity | Optional contextual value with source and verification status |
| Chapters / topics | Not verified | Optional, later-stage scope |
| Academic search | No text autocomplete verified | Reusable accessible search/select |
| Exam defaults | Existing general settings only | Teacher profile and assignment-based defaults |
| Exam context | Minimal exam metadata | Store a confirmed context snapshot |
| Direct exam creation | Existing | Preserve and extend |
| Profile-assisted creation | Not verified | Add an optional assignment-assisted route |
| Historical context | Existing exams retain their saved fields | Preserve old exams and snapshot new context |

These are source-inspection findings, not claims that no related information could exist elsewhere in future project work.

---

## 5. Target user experience

### 5.1 Teacher profile

Introduce a separate teacher profile route:

`/teacher/profile`

The profile should be distinct from:

`/register/profile`

The teacher profile should contain:

- Display name.
- Optional professional email.
- Optional professional phone/contact.
- Optional role or designation.
- Preferred default teaching assignment.
- Reusable examination preferences.
- Links to institutions and teaching assignments.

Do not duplicate the existing application language setting unnecessarily. The application already stores its UI locale in settings.

Contact fields are optional. No contact information should be required to use the application.

The generic seeded teacher record must be preserved. The first profile setup should allow the teacher to replace its display information without losing the record or creating a duplicate teacher.

### 5.2 Multiple institutions

A teacher may maintain multiple institutions.

Each institution record should support:

- Name.
- Country.
- Education sector/type, when known.
- Optional city or locality.
- Optional institutional identifier.
- Optional institution category.
- Verification status.
- Data provenance.
- Created and updated timestamps.

The model must not assume that all institutions belong to a single national board or qualification structure.

### 5.3 Teaching assignments

A teaching assignment represents a teacher's work in a particular academic context.

Examples include:

- A teacher teaching a subject at one institution in a particular academic year.
- The same teacher teaching a different subject at another institution.
- The same teacher teaching multiple grades or streams.
- The same teacher working with different boards or curricula.

An assignment should connect:

- Teacher.
- Institution.
- Country.
- Education sector.
- Board or academic authority, if applicable.
- Grade or qualification level, if applicable.
- Stream, if applicable.
- Academic year.
- Curriculum or syllabus, if applicable.
- Subject.
- Semester or term, if applicable.
- Existing register class, if applicable.
- Optional chapter/topic scope.

Fields that do not apply to a particular education system must remain optional.

An assignment is reusable context, not an examination record.

### 5.4 Academic selection

The academic selection interface should support the following contextual dimensions where applicable:

1. Country.
2. Education sector.
3. Institution.
4. Board or academic authority.
5. Grade or qualification level.
6. Stream.
7. Academic year.
8. Curriculum or syllabus.
9. Semester or term.
10. Subject.
11. Existing class or section.
12. Optional chapter/topic scope.

The interface must not force every dimension to be completed.

The selection flow should adapt to the chosen academic context. For example, a semester-based university curriculum should not be forced into a school-grade structure.

### 5.5 Search-as-you-type

Create a reusable search/select service and UI component.

Expected behaviour:

- Exact-match priority.
- Prefix-match priority.
- Partial substring matching.
- Normalized case and whitespace.
- Safe spelling-tolerance suggestions where appropriate.
- Context-aware filtering.
- Keyboard navigation.
- Mouse/touch selection.
- Accessible focus and active-option states.
- Clear selected-value display.
- Recent selections where useful.
- Optional custom values for suitable fields.

A highlighted suggestion is not a committed value. The user must explicitly select it.

Fuzzy matching must never silently convert one institution, board, subject, or curriculum into another.

Custom values must be visibly identified as teacher-entered or unverified until confirmed.

---

## 6. Proposed data architecture

### 6.1 Extend EvalBeeRecords

The proposed first migration is an additive upgrade from version 2 to version 3.

New stores:

- `institutions`
- `teachingAssignments`

Keep the existing `teacher` store as the single local teacher profile.

Keep existing stores for subjects, sessions, classes, students, enrolments, templates, and links.

Do not create a second teacher store or a duplicate student register.

### 6.2 Teacher record

Use the existing `teacher-primary` record.

Proposed fields:

- `id`
- `name` (legacy compatibility)
- `displayName`
- `role`
- `email` (optional)
- `phone` (optional)
- `designation` (optional)
- `preferences`
- `createdAt`
- `updatedAt`
- `schemaVersion`

`preferences` may contain:

- `defaultAssignmentId`
- `examDefaults`
- Optional recent selection references.

Do not store a second copy of the application UI locale unless a separately justified requirement emerges.

### 6.3 Institution record

Proposed record:

- `id`
- `name`
- `normalizedName`
- `countryCode`
- `countryLabel`
- `sector`
- `institutionType`
- `city`
- `externalIdentifiers`
- `verificationStatus`
- `provenance`
- `active`
- `createdAt`
- `updatedAt`
- `schemaVersion`

Use stable IDs. Do not use display names as primary keys.

### 6.4 Teaching assignment record

Proposed record:

- `id`
- `teacherId`
- `institutionId`
- `label`
- `role`
- `active`
- `academicContext`
- `provenance`
- `createdAt`
- `updatedAt`
- `schemaVersion`

`academicContext` is a flexible object containing optional values for:

- Country.
- Education sector.
- Board/authority.
- Grade/level.
- Stream.
- Academic year.
- Curriculum/syllabus.
- Semester/term.
- Subject.
- Existing register class.
- Chapter/topic scope.

Each contextual value should preserve its identifier, display label, source, and verification status where applicable.

### 6.5 Reuse existing entities

The implementation must follow these rules:

- Use the existing subject record when a canonical subject code exists.
- Do not insert custom teacher-entered subjects into the read-only global catalogue automatically.
- Preserve custom subject labels inside the assignment context when no canonical subject exists.
- Reuse existing session records when their academic-year representation is appropriate.
- Reuse existing register class records when a class is selected.
- Do not create a duplicate class merely to represent a grade, stream, or academic level.
- Do not treat a semester as equivalent to a school grade.
- Do not add a separate board or curriculum database until a real data source and a concrete reuse requirement justify it.

### 6.6 Examination context snapshot

New exams should optionally store a snapshot such as:

- `teacherId`
- `assignmentId`
- `contextSnapshot`
- `contextSnapshot.schemaVersion`
- `contextSnapshot.createdAt`

The snapshot should preserve the selected institution and academic context as they existed when the exam was created.

The snapshot should include display labels as well as stable IDs. This allows an old exam to remain understandable even if a reference record is later renamed or deactivated.

The existing `classId` field remains supported.

The new context fields must be additive. Old exams without these fields must continue to load normally.

### 6.7 Snapshot immutability

Changing a teacher's profile, institution, assignment, or defaults must not rewrite old exam snapshots.

Editing an exam should preserve its existing context unless the teacher explicitly changes that exam's context.

A new exam should receive a new snapshot based on the values the teacher confirms.

---

## 7. Default inheritance and conflict resolution

Use the following proposed precedence:

1. Explicit value entered and confirmed in the current exam.
2. Explicitly selected teaching assignment.
3. Teacher's saved default assignment.
4. Teacher's saved examination preferences.
5. Existing application defaults.
6. Ask the teacher when a required value remains unresolved.

Important behaviour:

- Defaults prefill fields; they do not lock them.
- A teacher can override defaults for an individual exam.
- A blank optional field remains blank.
- The system must not invent an institution, board, curriculum, grade, stream, or subject.
- A stale or inactive assignment must be visibly identified.
- A selected assignment must be confirmed before its values are applied.
- Profile changes affect future defaults, not historical exams.

---

## 8. Two independent examination workflows

### Workflow A — Profile-assisted exam creation

1. Open the teacher profile or assignment list.
2. Select a teaching assignment.
3. Review the institution and academic context.
4. Choose Create Exam.
5. Open the existing exam form with the assignment context preloaded.
6. Enter exam-specific fields.
7. Review the complete exam context.
8. Save the exam and its context snapshot.

This workflow is a convenience path, not a mandatory prerequisite.

### Workflow B — Direct exam creation

1. Open the existing Exams area.
2. Select New Exam.
3. Enter exam-specific fields.
4. Optionally select a saved assignment.
5. Alternatively enter academic context directly.
6. Review the values.
7. Save the exam.

A teacher must be able to create an exam without completing a teacher profile or institution setup.

Both workflows must use the same underlying exam form and save operation.

A profile-assisted route may pass an assignment identifier through a query parameter, but it must not introduce a second exam persistence implementation.

---

## 9. Search and selector architecture

Proposed separation:

- A pure search/normalization service.
- A reusable DOM-based autocomplete component.
- Context-specific data providers.

The search service should not access IndexedDB directly.

The component should receive:

- Candidate records.
- Display label function.
- Search configuration.
- Context filters.
- Selection callback.
- Optional custom-value policy.

The component must not own academic business rules.

The controller and data layer remain responsible for retrieving records and persisting changes.

Search ranking should be deterministic and tested. A suitable initial order is:

1. Exact normalized match.
2. Prefix match.
3. Token prefix match.
4. Substring match.
5. Conservative spelling-tolerance match.

The active suggestion is only a visual state until explicitly selected.

---

## 10. Migration and persistence strategy

### 10.1 Migration

Proposed migration:

- EvalBeeRecords version 2 → version 3.
- Add `institutions`.
- Add `teachingAssignments`.
- Keep existing stores and their records.
- Do not change EvalBeeClone database version for the initial teacher-profile feature.

New stores should define their own indexes at creation.

Avoid modifying existing IndexedDB indexes unless a separately reviewed migration explicitly handles them. The current migration runner creates missing stores but does not provide a general index-reconciliation facility for existing stores.

### 10.2 Data safety

Before implementation:

- Confirm a fresh project backup exists.
- Export the application's existing database backup using the supported backup workflow.
- Record the existing test and quality-gate baseline.
- Do not overwrite the user's existing backup.

### 10.3 Backup compatibility

The existing backup module must be inspected and tested with the new stores.

Requirements:

- Export includes institutions and teaching assignments.
- Restore preserves their IDs and relationships.
- Older backups without the new stores remain importable.
- A restore must not silently delete unrelated current data.
- Import validation must detect malformed references and duplicate IDs.

### 10.4 Local-first behaviour

The new functionality must work without an account, server, cloud database, or mandatory network request.

Reference datasets may be imported locally after validation.

---

## 11. Reference-data and provenance policy

Reference data and user data must remain distinguishable.

Suggested provenance categories:

- `official`
- `institution_verified`
- `secondary_source`
- `teacher_supplied`
- `imported_unverified`
- `custom`

Suggested verification states:

- `verified`
- `unverified`
- `historical`
- `announced`
- `needs_review`

A country or board being present in a dataset does not prove that its curriculum or syllabus is current or verified.

Do not describe any academic dataset as globally complete without evidence.

### External dataset evaluation

The previously discussed `zedu_education_master_dataset_v3.json` is a candidate for evaluation, not an approved import.

Its actual file, structure, licence, coverage, provenance, identifiers, and compatibility have not been established by this source inspection.

Before integration:

1. Locate or receive the exact dataset.
2. Inspect its complete schema.
3. Validate its licence and redistribution permissions.
4. Measure country, institution, board, grade, stream, subject, and curriculum coverage.
5. Identify duplicates and conflicting identifiers.
6. Determine whether its records can map to the existing catalogue.
7. Preserve source and verification metadata.
8. Import only after a separate approval.

Do not place student personal information in a global academic reference dataset.

---

## 12. Proposed implementation phases

### Phase 0 — Design and safety checkpoint

- Confirm the design.
- Confirm the exact external dataset, if it is to be evaluated.
- Verify the current project backup.
- Verify the current browser database backup.
- Record test baseline.
- Review existing backup/restore implementation.

**Exit:** approved design and safe recovery point.

### Phase 1 — Data-layer extension

- Add EvalBeeRecords version 3.
- Add institutions store.
- Add teachingAssignments store.
- Extend teacher record handling.
- Add controller-mediated CRUD methods.
- Add validation and reference integrity checks.
- Extend backup/restore tests.

**Exit:** migrations, CRUD, backup, restore, and legacy compatibility tests pass.

### Phase 2 — Teacher profile and assignments

- Add `/teacher/profile`.
- Add teacher profile editing.
- Add institution management.
- Add assignment management.
- Add default assignment selection.
- Keep the student profile unchanged.

**Exit:** teacher profile and multiple assignments persist correctly.

### Phase 3 — Academic search/select

- Implement normalization and matching helpers.
- Implement reusable autocomplete.
- Add context filtering.
- Add keyboard and pointer interaction.
- Add explicit custom-value handling.
- Add provenance and verification indicators.

**Exit:** selectors work accessibly, deterministically, and without silent selection.

### Phase 4 — Exam integration

- Extend the existing exam form.
- Support optional assignment selection.
- Support direct academic context entry.
- Support profile-assisted creation.
- Preserve existing exam fields.
- Save context snapshots.
- Preserve snapshots on ordinary profile changes.

**Exit:** both exam workflows work through the same form and persistence path.

### Phase 5 — Reference dataset assessment

- Inspect the exact candidate dataset.
- Produce a compatibility report.
- Decide whether to import all, part, or none of it.
- Validate import and rollback behaviour.

**Exit:** explicit approval and verified import, or a documented decision not to import.

### Phase 6 — Regression and release review

Verify:

- Existing student register.
- Student profile and enrolments.
- Existing subject catalogue.
- Class creation and register.
- Existing exam creation and editing.
- Answer-key upload and editing.
- Sheet generation and printing.
- OMR scan and review.
- Scoring and ranking.
- Reports and exports.
- Backup and restore.
- Offline behaviour.
- New teacher profile and assignments.
- Multiple institutions.
- Search and custom values.
- Historical exam snapshots.

**Exit:** all applicable quality gates pass and no existing workflow regresses.

---

## 13. Test strategy

### Data-layer tests

- Teacher profile create/read/update.
- Generic seeded teacher record upgrade.
- Institution CRUD.
- Multiple institutions for one teacher.
- Assignment CRUD.
- Assignment references valid institution.
- Subject reference resolution.
- Custom subject handling.
- Inactive assignment behaviour.
- Duplicate and invalid IDs.
- Migration from version 2 to version 3.
- Existing records preserved.
- Backup/restore round-trip.
- Older backup compatibility.

### Search tests

- Exact match.
- Prefix match.
- Partial match.
- Case normalization.
- Whitespace normalization.
- Conservative spelling tolerance.
- Context filtering.
- No results.
- Custom-value policy.
- Highlight does not commit.
- Keyboard navigation.
- Explicit selection.
- Accessible focus behaviour.

### Exam tests

- Direct exam creation without profile.
- Direct creation with manually selected context.
- Profile-assisted creation.
- Assignment prefill.
- Explicit override precedence.
- Existing classId compatibility.
- Existing exam editing.
- Snapshot creation.
- Snapshot preservation after teacher profile change.
- Snapshot preservation after assignment change.
- Legacy exam without context snapshot.

### Regression tests

Run the existing project commands, including the relevant unit tests, self-tests, build, lint, import/dependency checks, licence checks, and sheet-print checks.

Do not reduce existing test counts or remove established regression coverage.

---

## 14. Risks and safeguards

| Risk | Safeguard |
|---|---|
| Confusing student profile with teacher profile | Separate `/teacher/profile` route |
| Duplicate academic entities | Reuse existing subject, semester, and class records |
| Overly rigid global academic hierarchy | Optional context dimensions |
| Incorrect default application | Explicit precedence and review before save |
| Historical exam context changes | Immutable creation-time snapshot |
| Invalid institution/assignment links | Referential validation |
| Duplicate or ambiguous search results | Explicit selection and deterministic ranking |
| Unverified dataset records | Provenance and verification status |
| Migration damage | Additive migration and backup/restore tests |
| Existing exam workflow regression | Extend the existing form and mutation path |
| OMR regression | No changes to OMR geometry, recognition, or scoring |
| Offline failure | No mandatory remote dependency |

---

## 15. Explicit non-goals

This integration does not authorize:

- Replacing evalBee v2.
- Rebuilding the student register.
- Replacing the existing exam form with a separate application.
- Rewriting OMR recognition or sheet geometry.
- Changing scoring, ranking, or result calculations.
- Introducing a server, account system, or mandatory cloud service.
- Adding a new JavaScript framework.
- Adding unnecessary runtime dependencies.
- Importing an uninspected academic dataset.
- Treating a reference dataset as authoritative without evidence.
- Automatically changing historical exams.
- Making teacher profile setup mandatory for direct exam creation.

---

## 16. Implementation boundaries

The following are the expected primary integration points, subject to a final source review immediately before implementation:

| Concern | Existing or proposed location |
|---|---|
| Teacher and institution persistence | `src/db/evalbee-records.js` |
| Database migration | `src/db/migration-runner.js` and records migration definitions |
| Teacher and assignment mutations | `src/app.js` |
| Teacher profile view | Proposed `src/views/teacher/teacher-profile-view.js` |
| Institution/assignment UI | Proposed teacher feature views or sections |
| Route registration | `src/routes/index.js` |
| Academic search logic | Proposed `src/services/academic-search.js` |
| Search/select UI | Proposed `src/components/academic-autocomplete.js` |
| Exam context integration | `src/views/exams/exam-form-view.js` |
| Exam persistence | `src/db/evalbee-clone.js` |
| Translations | `src/i18n/en.js` |
| Tests | Existing `tests/unit/` and self-test conventions |
| Backup/restore | Existing `src/db/backup.js` |

Views must not write directly to IndexedDB. Mutations should go through `App` methods, consistent with the existing architecture.

---

## 17. Approval gates

No application source modification is implied by this document.

Before implementation, confirm:

1. The proposed teacher, institution, and assignment data model.
2. The proposed two-workflow exam experience.
3. The context snapshot and inheritance rules.
4. The migration and backup approach.
5. Whether the external academic dataset should be evaluated.

After approval, implementation should proceed in the phases above, one independently testable step at a time.

## 18. Final design position

The recommended architecture is a small, additive teacher-and-academic layer over the existing evalBee v2 foundations:

- One local teacher profile.
- Multiple institution records.
- Multiple teaching assignments.
- Reuse of existing academic catalogue and register entities.
- Flexible academic context rather than a rigid universal hierarchy.
- Reusable search/select controls.
- One exam form supporting both direct and profile-assisted creation.
- A confirmed academic-context snapshot stored with each new exam.
- No alteration of historical context or existing OMR workflows.

**Implementation status: NOT STARTED.**
