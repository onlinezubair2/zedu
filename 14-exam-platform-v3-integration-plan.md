# Zedu School-Aware Examination Production --- Master Integration Plan

## Revision 4 --- School, Syllabus, AI, DOCX, Deterministic Sets, and Atomic Handoff

**Document status:** Proposed implementation specification; owner
approval required before code changes\
**Target repository:** `onlinezubair2/zedu`\
**Baseline application:** Existing local-first Zedu / EvalBee Clone
application\
**Revision relationship:** This revision supersedes conflicting
requirements in Revision 3. The complete Revision 3 document is retained
unchanged in Appendix A of this file. The original user-supplied v3 plan
remains preserved inside Revision 3's original-source appendix.

------------------------------------------------------------------------

# PART I --- REVISION 4 AUTHORITY AND IMPLEMENTATION RULES

## 0. Document control, precedence, and scope

### 0.1 Purpose

Revision 4 expands the exam-generation module into a school-aware
examination production system. It must integrate with the existing Zedu
application without replacing or destabilising its established manual
exam, answer-key, scanning, grading, result, and reporting workflows.

The integrated product has four connected responsibilities:

1.  **Institution and academic administration:** institutions, users,
    roles, classes, students, courses, teaching assignments, and
    reusable syllabus data.
2.  **Question preparation:** import existing questions, generate
    questions from a syllabus using AI, normalize them into one question
    bank, tag them against the syllabus, and obtain teacher approval.
3.  **Examination production:** create reviewed Section-B and Section-C
    papers, generate deterministic Sets 01--99, create one answer key
    and one bubble sheet per set, and produce DOCX question papers.
4.  **Native Zedu handoff:** save canonical exam metadata and answer
    keys so existing Zedu scanning, key selection, scoring, results, and
    reporting can consume them without a parallel grading system.

### 0.2 Precedence

When this revision and Revision 3 disagree, use this order:

1.  Revision 4 requirements and decisions in Parts I--VII.
2.  Repository contracts verified in Section 2 of this revision.
3.  Revision 3 implementation details where they do not conflict with
    Revision 4.
4.  The original v3 integration plan retained in Revision 3's Appendix
    D.  

Revision 3 is retained as a complete historical implementation baseline.
It is not deleted, compressed, or silently rewritten. Its conflicting
statements are superseded by the explicit Revision 4 corrections below.

### 0.3 Requirements newly adopted in Revision 4

The following are now in scope:

-   Institution-level ownership above teachers.
-   Individual user records and role-based membership.
-   Principal/HOD and teacher permissions.
-   Course assignment restrictions for teachers.
-   Reusable institute name and logo.
-   Reusable classes and student records with historical snapshots.
-   Institution/class/course-scoped syllabus records and versioning.
-   CSV, XLSX, and DOCX question-source import.
-   Explicitly unsupported PDF question-source import.
-   AI-generated questions from the syllabus.
-   AI tagging against the institution's syllabus.
-   A common question-bank pipeline for imported and AI-generated
    questions.
-   Mandatory Section-B and Section-C in every generated question paper.
-   DOCX output.
-   Set numbers from `01` through `99`.
-   A separate stored seed for each set, printed on the corresponding
    question paper.
-   One shared TEST ID across all sets belonging to the same exam.
-   One native Zedu answer key per set, carrying question tags as
    additive metadata.
-   One generated bubble sheet per set, retaining the existing
    roll-number entry field.
-   Optional, explicitly confirmed QR generation.
-   Atomic persistence of the exam, sets, DOCX papers, seeds, keys,
    bubble sheets, and generation record.
-   Search, retrieval, and deterministic reproduction.
-   Immutable committed generations after answer keys have been handed
    to the existing application.
-   Institution, user, course-assignment, and billing data structures
    prepared before their full feature activation.
-   Billing disabled by default behind feature flags.

### 0.4 Existing requirements retained

Unless explicitly superseded above, retain all Revision 3 protections:

-   Additive database migrations.
-   Existing `keySets` record compatibility.
-   Existing scan and scoring contracts.
-   Deterministic generation and golden tests.
-   Frozen generation snapshots.
-   Explicit preview and confirmation before persistence.
-   No silent overwrites.
-   Existing backup/restore coverage.
-   Existing OMR templates and geometry.
-   Existing manual exam creation and answer-key import.
-   No PDF question-source import.
-   No speculative scoring tolerance changes.
-   No decorative or non-functional controls.
-   No repository changes, commits, or pushes without owner
    authorization.

------------------------------------------------------------------------

# PART II --- VERIFIED REPOSITORY CONTRACTS AND ARCHITECTURAL CONSEQUENCES

## 1. Existing application: what is already present

The implementation AI must re-open the current local files before
changing anything. The following contracts were verified against the
repository source during preparation of this revision. If the local
repository differs, stop and report the drift before implementation.

### 1.1 Existing application architecture

The current `package.json` identifies the application as:

-   Local-first.
-   Browser-based.
-   No server.
-   No account.
-   No cloud dependency.

It uses Vanilla JavaScript ES modules, Vite, IndexedDB, Canvas-based OMR
processing, and a PWA shell.

**Important architectural consequence:** institution records and role
fields in IndexedDB are not, by themselves, secure multi-user
authentication or tenant isolation. A user with access to the browser
profile can inspect or modify local data. A school account that must
securely share data across multiple teachers and devices requires a
trusted authentication and authorization boundary outside the browser.

### 1.2 Existing databases

Zedu currently has two separate IndexedDB databases:

  ----------------------------------------------------------------------
  Database               Existing               Relevant existing
                         responsibility         records
  ---------------------- ---------------------- ------------------------
  `EvalBeeClone`         Exams, answer keys,    `exams`, `keySets`,
                         results, scan-related  `results`, `settings`,
                         records                `classes`, `examTypes`,
                                                and other OMR stores

  `EvalBeeRecords`       Teacher and academic   `teacher`,
                         context                `institutions`,
                                                `teachingAssignments`,
                                                `subjects`, `classes`,
                                                `students`,
                                                `enrolments`,
                                                `sessions`, `templates`,
                                                `links`
  ----------------------------------------------------------------------

These are separate IndexedDB databases. IndexedDB cannot create one
transaction spanning both databases.

**Required design:** the final exam-generation commit must write all
exam-production records and binary artifacts into `EvalBeeClone` in one
transaction. Institution, user, membership, course-assignment, and
syllabus records remain in `EvalBeeRecords` or the future authoritative
backend. Their relevant values are read before generation and copied
into immutable snapshots inside the `EvalBeeClone` exam and generation
records.

Do not claim that a transaction across `EvalBeeClone` and
`EvalBeeRecords` is atomic.

### 1.3 Existing institutional and academic stores

`src/db/evalbee-records.js` already defines:

-   `teacher`
-   `institutions`
-   `teachingAssignments`
-   `subjects`
-   `classes`
-   `students`
-   `enrolments`
-   `sessions`
-   `templates`
-   `links`

It already has `putInstitution`, `getInstitution`, `getInstitutions`,
`putTeachingAssignment`, `getTeachingAssignments`,
`getAssignmentsByInstitution`, `getAssignmentsByTeacher`, `putSubject`,
`getSubjects`, `putClass`, `getClasses`, `putStudent`, `getStudents`,
and related methods.

Therefore:

-   Do not create a duplicate `institutions` store.
-   Do not create a duplicate `subjects` store and call it `courses`.
-   Treat the existing `subjects` records as the canonical
    course/subject records in the first implementation.
-   Extend `teachingAssignments` into the canonical
    institution--user--course--class assignment table.
-   Add a general `users` store because the current `teacher` store is
    effectively a single primary teacher profile, not a multi-user
    account registry.
-   Add institution membership records to represent principal, HOD, and
    teacher roles.
-   Retain compatibility with the legacy `teacher-primary` record.

The user-facing term may be **Course**. The repository-facing canonical
field remains `subjectId` unless a separately approved migration
establishes a different canonical identifier.

### 1.4 Existing exam metadata

The current application uses these exam fields:

-   `name`
-   `maxMarks`
-   `classId`
-   `examType`
-   `examNumber`
-   `instituteName`
-   `instituteLogo`
-   `assignmentId`
-   `contextSnapshot`
-   `expectedTestId`

The new module must populate these existing fields. It may add fields
such as `institutionId`, `ownerUserId`, `courseId`/`subjectId`,
`generationId`, `generationLocked`, and immutable snapshots. It must not
create a parallel exam record that the existing application cannot
consume.

### 1.5 Existing TEST ID and SET contracts

The repository's `src/utils/exam-metadata.js` defines:

-   `normaliseSetNumber(value)` and `isValidSetNumber(value)`.
-   Set-number range `01` through `99`.
-   `normaliseTestId(value)` and `isValidTestId(value)`.
-   TEST ID range `000` through `999`.
-   `deriveTestIdFromProfile(profile)`.

The current TEST ID formula is:

`TEST_ID = examType * 100 + examNumber`

The result is normalized to a three-digit string. Use the existing
helper and exam-profile conventions. Do not invent another TEST ID
algorithm.

### 1.6 Critical answer-key selection finding

The current `src/services/key-selection.js` is explicit about the
matching behaviour:

1.  The batch is expected to contain sheets for one exam.
2.  The exam context supplies the candidate key pool.
3.  The SET number is the primary answer-key selector.
4.  TEST ID is used to scope the candidate pool when the expected TEST
    ID is known.
5.  A mis-written TEST ID produces a warning; it does not automatically
    switch exams or block grading.
6.  Within the candidate pool, the selector prefers the same SET number
    and TEST ID, then falls back to the same SET number.
7.  If no matching set exists, it can fall back to the first key with a
    notice.

**Conclusion:** do not describe the existing app as selecting an answer
key by TEST ID alone. Its practical identity is the exam-scoped key pool
plus SET number, with TEST ID used for scope and mismatch detection.

For generated examinations, the new module must enforce this invariant:

> Within one `examId`, one TEST ID and one SET number must never resolve
> to two different generated answer keys.

The generated module must not depend on the old selector's fallback
behaviour to resolve a duplicate or conflicting key.

### 1.7 Existing result-version contract

The current `src/services/results.js` `validateResult(record)` requires
fields including:

-   `examId`
-   `setId`
-   `rollNumber`
-   `studentId`
-   `sheetId`
-   `createdAt`

It does not require a generation revision, answer-key version, or
`keyVersion` field.

The existing answer-key selection path does not compare a key-version
value before grading.

**Decision:** until a separately approved migration changes the scan and
result contracts, a committed generated exam must be immutable after its
answer keys are handed to the existing application. Do not silently
replace a key under the same exam identity, TEST ID, and SET number.

### 1.8 Existing answer-key contract

The existing key-set record is stored in `keySets` and includes:

``` js
{
  id,
  examId,
  set,
  testId,
  negative,
  negativeValue,
  questions: [
    {
      id,
      type,
      answerSheetColumn,
      answer
    }
  ],
  createdAt
}
```

The generated key must preserve these fields and their existing
meanings.

Additional metadata may be added to each question object, including:

-   `itemId`
-   `section`
-   `subject`
-   `tags`
-   `syllabusVersionId`
-   `sourceQuestionRevision`

These are additive fields. Existing scoring must continue to read the
original fields exactly as before. Do not rename or reinterpret `id`,
`type`, `answerSheetColumn`, or `answer`.

The existing `src/services/scoring.js` reads optional `section` and
`subject` values and ignores unrelated extra metadata. Regression tests
must prove that adding `tags` does not change scores.

### 1.9 Existing multi-store transaction contract

`src/db/idb.js` exports:

`withTransaction(db, storeNames, mode, fn)`

The callback receives:

-   The first named object store.
-   The full transaction as its second argument.

For a multi-store write, use the second argument:

``` js
withTransaction(db, ['exams', 'keySets', 'generations', 'generatedArtifacts'], 'readwrite',
  (firstStore, tx) => {
    tx.objectStore('exams').put(exam);
    tx.objectStore('keySets').put(keySet);
    tx.objectStore('generations').put(generation);
    tx.objectStore('generatedArtifacts').put(artifact);
  }
);
```

This is an illustrative contract, not a complete implementation.

**Transaction rules:**

-   Finish all AI calls before the transaction.
-   Finish all document rendering before the transaction.
-   Finish all PDF rendering before the transaction.
-   Finish all validation before the transaction.
-   Calculate IDs and hashes before the transaction.
-   Queue every `put`/`add` synchronously inside the transaction
    callback.
-   Do not perform network requests, timers, user prompts, DOCX
    generation, PDF generation, or unrelated asynchronous work inside
    the transaction.
-   Do not call the existing single-store `_write()` repeatedly and
    describe the sequence as atomic.
-   Any thrown error or failed request must abort the whole transaction.
-   The method returns success only after transaction completion.

### 1.10 Existing application controller

`src/app.js` already exposes methods for:

-   Exam creation and retrieval.
-   Answer-key creation and retrieval.
-   Answer-key deletion and update.
-   Institution access.
-   Teaching-assignment access.
-   Teacher profile access.
-   Student and class operations.

New views must continue to call the application controller. Views must
not write directly to IndexedDB.

The existing `updateAnswerKeysForExam()` deletes and recreates keys
sequentially. It is not suitable for atomic generated-exam persistence.

------------------------------------------------------------------------

## 2. Architecture decision: school accounts versus local-only operation

### 2.1 The unavoidable distinction

There are two different capabilities:

**Local data partitioning** means records carry `institutionId` and
`ownerUserId`, and the UI filters records by those values.

**Secure multi-user isolation** means a teacher cannot retrieve another
teacher's data by changing browser state, calling a service directly,
inspecting local storage, or making a forged API request.

The first can be implemented in IndexedDB. The second cannot be
guaranteed by browser-side code alone.

### 2.2 Recommended architecture

Adopt a hybrid architecture:

-   Keep Zedu's existing browser application and IndexedDB stores.
-   Keep OMR scanning and grading usable offline.
-   Add an authentication and authorization service for accounts and
    institution membership.
-   Add an institution-aware persistence/API layer for shared school
    data.
-   Keep AI provider credentials on the server; never embed provider
    secrets in browser JavaScript.
-   Keep IndexedDB as a local working cache and offline workspace.
-   Synchronize authorized records using explicit ownership and
    institution identifiers.
-   Enforce access rules on the server for every read and write.
-   Apply the same permission rules in the UI for usability, but never
    treat UI filtering as the security boundary.

Do not select a specific backend vendor without owner approval. Keep
provider interfaces replaceable.

### 2.3 If the owner requires no backend

A local-only mode can still support:

-   One local teacher workspace.
-   Local institution and course metadata.
-   Local question-bank preparation.
-   Local exam generation.
-   Existing OMR scanning and grading.
-   Local export and backup.

It cannot honestly promise secure multi-teacher access, school-wide
sharing across devices, secure AI provider credentials, or
server-enforced billing.

Do not activate the school tier or claim secure account separation in a
local-only deployment.

### 2.4 Architecture decision gate

Before implementation of account activation, the owner must approve one
of:

-   **Recommended:** hybrid local-first application with a backend
    authentication/authorization boundary.
-   **Restricted first release:** local-only teacher workspace, with
    institution/user schemas prepared but school-level multi-user access
    disabled.

The data model below is designed to support both, but the product claims
and rollout gates differ.

------------------------------------------------------------------------

# PART III --- USERS, OWNERSHIP, INSTITUTIONS, COURSES, AND REUSABLE SETUP

## 3. Roles and permissions

### 3.1 Initial roles

Use these role identifiers:

-   `teacher`
-   `hod`
-   `principal`

Do not use display labels as permission identifiers.

### 3.2 Permission matrix

  ------------------------------------------------------------------------
  Capability                 Teacher                HOD          Principal
  ---------------- ----------------- ------------------ ------------------
  View own                       Yes                Yes                Yes
  question bank                                         

  Edit own                       Yes                Yes                Yes
  question bank                                         

  View another                    No   Institution-wide   Institution-wide
  teacher's                                             
  private question                                      
  bank                                                  

  View own exam                  Yes                Yes                Yes
  records                                               

  View all                        No                Yes                Yes
  institution exam                                      
  records                                               

  View assigned                  Yes                Yes                Yes
  courses                                               

  View all                        No                Yes                Yes
  institution                                           
  courses                                               

  Work in an                      No                Yes                Yes
  unassigned                                            
  course                                                

  Add/edit         Yes, if permitted                Yes                Yes
  syllabus for        by institution                    
  assigned course             policy                    

  Add/edit                        No                Yes                Yes
  syllabus for any                                      
  institution                                           
  course                                                

  Generate a paper               Yes                Yes                Yes
  for assigned                                          
  course                                                

  Generate a paper                No                Yes                Yes
  for any                                               
  institution                                           
  course                                                

  Assign teachers                 No Yes, if authorized                Yes
  to courses                                            

  Add/manage                      No   By granted admin                Yes
  institution                                    policy 
  users                                                 

  Change                          No Optional delegated                Yes
  institution                                permission 
  identity/logo                                         

  Access billing                  No      No by default                Yes
  administration                                        
  ------------------------------------------------------------------------

The first implementation may activate only teacher accounts. The role
model and records must already support HOD and principal accounts.

### 3.3 Ownership rules

Every teacher-owned question, paper, answer key, exam, and generation
record must carry:

-   `institutionId`
-   `ownerUserId`
-   `createdByUserId`
-   `createdAt`
-   `updatedAt`
-   `schemaVersion`

Course-scoped records also carry:

-   `subjectId` --- repository-facing course identity.
-   `classId` --- where the item or syllabus is class-specific.
-   `teachingAssignmentId` where applicable.

Rules:

1.  A teacher can access their own records only.
2.  A teacher can create or edit course-scoped records only when an
    active assignment grants access to that course/class.
3.  A teacher cannot grant themselves a course assignment by editing
    local data.
4.  HOD and principal access is institution-scoped.
5.  A principal/HOD-created exam records the actual `createdByUserId`;
    it must not impersonate the assigned teacher.
6.  A paper generated by an HOD/principal for a course remains
    institution-owned and records the responsible creator.
7.  Institution-level syllabus records are shared with authorized users
    of that institution.
8.  Private teacher question-bank records remain teacher-owned;
    school-level roles can inspect them according to the
    institution-wide permissions above.

### 3.4 Permission enforcement locations

Implement permission checks in three layers:

1.  **Route/UI layer:** hide or disable actions that the role cannot
    perform.
2.  **Application service layer:** reject unauthorized operations before
    persistence.
3.  **Backend/API layer:** enforce authorization using the authenticated
    identity and institution membership. This is the security boundary
    in hybrid mode.

A view must not be trusted to supply its own `ownerUserId` or
`institutionId`. The application service derives them from the
authenticated session/context.

### 3.5 Required authorization helpers

Add a pure permission module, for example:

`src/services/authorization.js`

Required helpers:

-   `getActiveMembership(userId, institutionId)`
-   `canViewInstitution(user, institutionId)`
-   `canManageInstitution(user, institutionId)`
-   `canViewRecord(user, record)`
-   `canEditRecord(user, record)`
-   `canAccessCourse(user, institutionId, subjectId, classId)`
-   `canManageSyllabus(user, institutionId, subjectId, classId)`
-   `canGenerateForCourse(user, institutionId, subjectId, classId)`

The helpers must be unit-testable without DOM or IndexedDB.

The backend must implement equivalent authorization rules. Do not assume
that a browser-side helper secures a remote API.

------------------------------------------------------------------------

## 4. Institution, user, membership, and course-assignment data model

### 4.1 Do not duplicate existing stores

Use the existing `EvalBeeRecords` database and extend it additively.

Existing stores to reuse:

-   `institutions`
-   `teachingAssignments`
-   `subjects`
-   `classes`
-   `students`
-   `enrolments`
-   `teacher` (legacy compatibility)

### 4.2 New `users` store

Add a general `users` store.

Suggested record:

``` js
{
  id,                       // stable user ID from auth provider or local UUID
  email,
  displayName,
  status,                   // 'active' | 'invited' | 'suspended'
  authProvider,
  authSubject,
  createdAt,
  updatedAt,
  schemaVersion
}
```

Do not store passwords or password hashes in browser IndexedDB.
Authentication credentials belong to the trusted authentication
provider.

### 4.3 New `institutionMemberships` store

Suggested record:

``` js
{
  id,
  institutionId,
  userId,
  role,                     // 'teacher' | 'hod' | 'principal'
  status,                   // 'active' | 'invited' | 'suspended'
  permissions,              // optional explicit delegated permissions
  joinedAt,
  createdAt,
  updatedAt,
  schemaVersion
}
```

Required indexes:

-   `byInstitution`
-   `byUser`
-   `byInstitutionUser`
-   `byRole`

A user may belong to more than one institution. The active institution
is a session/workspace selection, not a permanent property of the user.

### 4.4 Existing `teachingAssignments` becomes the course-assignment table

Do not create a parallel `courseAssignments` store unless a later
migration explicitly replaces the existing table.

Extend the current record with these canonical fields:

``` js
{
  id,
  institutionId,
  teacherId,                // retain for compatibility during migration
  userId,                   // canonical generic account identity
  subjectId,                // canonical course/subject identity
  classId,
  role,                     // normally 'teacher'
  active,
  academicContext,
  assignedByUserId,
  effectiveFrom,
  effectiveTo,
  createdAt,
  updatedAt,
  schemaVersion
}
```

Add indexes as required:

-   `byInstitution`
-   `byTeacher` (retain existing)
-   `byUser`
-   `bySubject`
-   `byClass`
-   `byInstitutionSubject`
-   `byInstitutionClass`

Migration rule:

-   Existing `teacherId` values remain readable.
-   Existing `teacher-primary` maps to a migrated user record or an
    explicitly documented legacy user identity.
-   New code writes `userId` and maintains `teacherId` only while
    compatibility requires it.
-   Do not delete the old `teacher` store in this tranche.

### 4.5 Existing `subjects` is the course catalogue

The UI may call a subject a course, but use the existing `subjects`
store and `subjectId` field as the canonical identity.

A course record should be institution-scoped when it is school-managed.
If the existing catalogue contains global or seeded course data,
preserve it and add institution-specific linkage rather than rewriting
existing catalogue records.

### 4.6 Existing classes and students

Reuse existing:

-   `classes`
-   `students`
-   `enrolments`

Add institution ownership where missing. Ensure the class/student
relationship remains stable.

Classes and students are reusable master records. Editing their current
names or membership must not rewrite historical exam papers or past
result displays.

### 4.7 Institution profile

The existing `institutions` store already exists. Extend its record as
needed for:

``` js
{
  id,
  name,
  normalizedName,
  logo,                     // existing compatible field or stable asset reference
  logoAssetId,
  contactDetails,
  academicDefaults,
  active,
  createdAt,
  updatedAt,
  schemaVersion
}
```

Store the institute name and logo once in the institution profile.

When a new exam is created, snapshot the exact institute name and logo
reference/content used for that exam into the exam record and generation
record. Updating the institution profile later affects future exams
only.

Do not rewrite historical exam snapshots when the school changes its
name or logo.

### 4.8 Historical snapshots

At exam creation, snapshot at minimum:

-   Institution name.
-   Institution logo reference or immutable logo asset.
-   Class name and class identifier.
-   Course/subject name and identifier.
-   Exam type label and code.
-   Exam number.
-   TEST ID.
-   Exam date, if used.
-   Syllabus version identifier.
-   Relevant teacher/creator display identity.

At result creation, preserve the student display identity used for that
sitting, including roll number and the student name snapshot where
available.

Reports for historical exams must render from snapshots, not silently
replace historical labels with the latest class, student, course, or
institution master-record values.

### 4.9 Migration and compatibility tests

Tests must prove:

-   Existing `teacher-primary` profile remains readable.
-   Existing institution records remain unchanged except additive
    fields.
-   Existing teaching assignments remain readable.
-   Legacy `teacherId` assignments still resolve.
-   New user and membership records are created.
-   Teacher course access is assignment-scoped.
-   HOD/principal access is institution-scoped.
-   A user from another institution cannot access the record.
-   Updating institution name/logo does not alter past exam snapshots.
-   Editing class/student master data does not alter past exam/result
    snapshots.
-   Backup and restore include every new store.

------------------------------------------------------------------------

# PART IV --- SYLLABUS, QUESTION BANK, IMPORT, AI, AND TAGGING

## 5. Syllabus management

### 5.1 Syllabus ownership and scope

A syllabus belongs to:

-   `institutionId`
-   `classId`
-   `subjectId`

The institution may have multiple syllabus versions for the same
class/course combination.

Teachers can enter or edit the syllabus only for courses/classes they
are assigned to, unless the institution delegates additional permission.

HOD and principal can add or edit syllabus data class by class for any
institution course.

### 5.2 Suggested syllabus stores

Add these stores to `EvalBeeRecords`:

-   `syllabi`
-   `syllabusVersions`

A single syllabus record identifies the class/course scope. A version
record stores the actual immutable syllabus structure.

Suggested syllabus version:

``` js
{
  id,
  syllabusId,
  institutionId,
  classId,
  subjectId,
  versionNumber,
  status,                   // 'draft' | 'published' | 'superseded'
  units: [
    {
      unitId,
      code,
      title,
      chapters: [
        {
          chapterId,
          code,
          title,
          topics: [
            {
              topicId,
              title,
              subtopics: [],
              learningOutcomes: []
            }
          ]
        }
      ]
    }
  ],
  source,
  createdByUserId,
  createdAt,
  publishedAt,
  schemaVersion
}
```

The exact nesting can be adjusted to the existing syllabus conventions,
but stable IDs are mandatory. Do not use topic text as the only
identity.

### 5.3 Versioning rules

-   Editing a published syllabus creates a new version.
-   Do not overwrite a published version used by an existing generation.
-   Every question tag references a `syllabusVersionId`.
-   Every generation snapshots the exact syllabus version and tag values
    used.
-   A new syllabus version may be used for future exams.
-   A past exam must remain reproducible from its stored snapshot even
    if the live syllabus changes.

### 5.4 Syllabus entry workflow

1.  Principal/HOD or assigned teacher opens the class/course syllabus.
2.  User enters units, chapters, topics, subtopics, and learning
    outcomes.
3.  The UI validates stable IDs, required titles, and duplicate entries.
4.  User previews the syllabus hierarchy.
5.  User publishes the syllabus version.
6.  The version becomes selectable by question import, AI generation,
    and tagging.
7.  Later edits create a new draft/version; they do not mutate a
    published version.

### 5.5 Syllabus acceptance tests

-   Syllabus is scoped by institution, class, and subject.
-   Teacher cannot edit an unassigned course.
-   HOD/principal can edit any institution course.
-   Published versions are immutable.
-   A question tagged to version 1 remains tagged to version 1 after
    version 2 is published.
-   A generation can be reproduced without reading the latest live
    syllabus.

------------------------------------------------------------------------

## 6. Unified question-bank model

### 6.1 One question bank for every source

There must be one canonical question-bank model.

These source paths all feed the same normalization and review pipeline:

1.  Existing paper uploaded as CSV.
2.  Existing paper uploaded as XLSX.
3.  Existing paper uploaded as DOCX.
4.  AI-generated questions created from a selected syllabus.

PDF is unsupported for question-source import. The UI must state this
clearly and return a named `unsupported-format` error. Do not silently
OCR a PDF or route it to an AI vision model.

### 6.2 Question provenance

Every question records how it entered the bank:

``` js
source: {
  sourceType,               // 'csv' | 'xlsx' | 'docx' | 'ai-generated' | 'manual'
  sourceFileName,
  sourceFileHash,
  sourceRowOrLocation,
  rawSource,
  aiProvider,
  aiModel,
  aiRequestId,
  promptVersion,
  generatedAt
}
```

Do not store a provider API secret or credential in the question record.

### 6.3 Canonical question record

Use the Revision 3 question schema as the base, with the following
additions:

``` js
{
  itemId,
  institutionId,
  ownerUserId,
  createdByUserId,
  examId,                   // optional until assigned to a specific exam
  subjectId,
  classId,

  status,                   // 'pending' | 'approved' | 'rejected'
  type,                     // existing BUILTIN_QUESTION_TYPES value
  section,                  // mandatory 'B' or 'C' for generated papers
  stem,
  options,
  answerOptionIds,

  marks,
  negative,
  negativeValue,
  selection,
  digits,
  decimalPlaces,
  invalid,

  tags: [
    {
      syllabusVersionId,
      unitId,
      chapterId,
      topicId,
      subtopicId,
      learningOutcomeId,
      bloomLevel,
      difficulty,
      provenance,            // 'teacher' | 'ai-suggested'
      confidence,
      reviewed,
      reviewedByUserId,
      reviewedAt
    }
  ],

  shuffle,
  rev,
  source,
  createdAt,
  updatedAt,
  schemaVersion
}
```

This is a target shape. Preserve the existing field semantics and use
the current question-type constants.

### 6.4 Question identity

-   `itemId` is stable across imports, edits, and generated sets.
-   `itemId` is not derived from the question text.
-   A typo correction must not create a new question identity.
-   A question imported from a template with a known ID reuses that ID
    after duplicate confirmation.
-   A new question receives an ID once and keeps it for life.
-   `rev` increments whenever approved content or approved tags change.
-   A generation stores the exact approved revision and content
    snapshot.

### 6.5 Question types

Use `BUILTIN_QUESTION_TYPES` and `validateQuestionType()` from
`src/utils/types.js`.

Do not introduce alternative string labels for existing types.

For unsupported subjective question scoring, preserve the existing
`SUBJECTIVE` type and its existing scoring semantics. Do not pretend
that an AI-generated answer key can automatically grade subjective
answers unless a separate, approved rubric workflow is implemented.

### 6.6 Section requirement

Every generated examination paper must contain both:

-   Section-B
-   Section-C

The generated paper must print Section-B first and Section-C second.

A generation is invalid if either section is missing or contains no
approved questions.

The first implementation does not need to add Section-A. If a future
requirement adds Section-A, it must be introduced as an explicit
extension rather than silently changing this Section-B/Section-C
contract.

------------------------------------------------------------------------

## 7. Question-source import: CSV, XLSX, and DOCX

### 7.1 Supported input matrix

  -----------------------------------------------------------------------
  Input                   Support                 Pipeline
  ----------------------- ----------------------- -----------------------
  `.csv`                  Supported               Existing CSV parsing
                                                  conventions + question
                                                  normalization

  `.xlsx`                 Supported               Existing `exceljs`
                                                  dependency + question
                                                  normalization

  `.docx`                 Supported               DOCX extraction
                                                  adapter + question
                                                  normalization

  `.pdf`                  Unsupported             Explicit error and
                                                  supported-format
                                                  explanation

  `.doc`                  Unsupported             Explicit error; require
                                                  DOCX conversion outside
                                                  the app

  Image/photo             Unsupported in this     Explicit error
                          tranche                 
  -----------------------------------------------------------------------

### 7.2 Required service boundaries

Use separate parsers but one canonical output:

-   `src/services/question-import.js`
-   `src/services/question-csv-import.js` (if separation is useful)
-   `src/services/question-xlsx-import.js` (if separation is useful)
-   `src/services/question-docx-import.js`
-   `src/services/question-normalize.js`
-   `src/services/question-template.js`

All source adapters must return the same normalized question structure
and issue model.

Do not allow each file parser to create its own question-bank schema.

### 7.3 DOCX extraction

DOCX is a ZIP-based OOXML document. Use a maintained DOCX extraction
library or a narrowly scoped OOXML adapter. The implementation must:

-   Extract paragraphs and tables in document order.
-   Preserve question boundaries.
-   Preserve section headings.
-   Preserve option order.
-   Preserve Unicode and RTL text.
-   Detect embedded images/figures and flag them as unsupported content
    requiring teacher review.
-   Never silently discard a table row or option.
-   Show the extracted result in preview before persistence.
-   Keep the original file and its hash as provenance when permitted by
    storage policy.

Do not claim that a DOCX import is accurate merely because the file
opened. Test real DOCX fixtures with tables, numbered lists, Unicode,
RTL text, and mixed paragraph/table layouts.

### 7.4 CSV/XLSX import

Retain Revision 3 protections:

-   Explicit header mapping confirmation.
-   Stable `itemId` column in the template.
-   One column per option.
-   Type inference presented once per file, not silently accepted.
-   Conservative stripping of typed labels.
-   Formula-injection protection on exported text.
-   Spreadsheet quirks: boolean cells, leading zeros, merged/hidden
    sheets, CRLF, BOM, encoding, non-Latin and RTL text.
-   Per-item duplicate resolution and old-vs-new comparison.
-   Explicit save confirmation.
-   Errors block persistence; warnings remain visible.

### 7.5 Unified preview

The preview must show:

-   Source filename and format.
-   Detected section.
-   Detected question count.
-   Detected question type.
-   Stem.
-   Options in source order.
-   Correct answer evidence.
-   Marks.
-   Syllabus tags, if already available.
-   Label stripping and normalization changes.
-   Duplicate matches.
-   Unsupported embedded content.
-   Errors and warnings.
-   Proposed destination institution/class/course.
-   Owner identity.
-   The number of questions destined for Section-B and Section-C.

No question is approved merely because it parsed successfully.

### 7.6 Save gating

The teacher must explicitly confirm the import.

Imported questions enter the question bank as `pending` unless the user
explicitly accepts a clean-row bulk approval action. A parser must never
silently mark all questions approved.

------------------------------------------------------------------------

## 8. AI question generation and AI syllabus tagging

### 8.1 Two AI capabilities

The integrated AI layer has two separate operations:

1.  **AI question generation:** create draft questions from a selected
    syllabus version.
2.  **AI question tagging:** map imported or AI-generated questions to
    the selected syllabus structure.

Both operations feed the same question-bank and review workflow.

### 8.2 AI question-generation inputs

The user selects:

-   Institution.
-   Class.
-   Course/subject.
-   Published syllabus version.
-   Target syllabus units/chapters/topics.
-   Number of questions requested.
-   Required sections: Section-B and Section-C.
-   Allowed existing question types.
-   Marks or marks distribution.
-   Difficulty distribution, if configured.
-   Bloom-level distribution, if configured.
-   Any course-specific instructions.

The exact UI defaults may be chosen during implementation, but the
request and response must be validated against the selected syllabus and
existing question schema.

### 8.3 AI-generated question rules

-   AI output is draft content.
-   Every question must have a stable `itemId`.
-   Every question must identify Section-B or Section-C.
-   AI must not invent syllabus IDs.
-   AI may select only IDs from the selected published syllabus version.
-   Unknown topic/chapter/learning-outcome labels are returned as
    unresolved suggestions, not accepted as facts.
-   Correct answers must be represented using the canonical question
    model.
-   For choice questions, the correct answer must resolve to a declared
    `optionId`.
-   Questions that fail schema validation are rejected before review.
-   AI output never enters a committed exam without
    teacher/HOD/principal approval.

### 8.4 AI tagging rules

For every question, AI proposes tags against the selected syllabus
version.

The tag record must preserve:

-   Syllabus version.
-   Unit/chapter/topic/subtopic/learning-outcome IDs where applicable.
-   Bloom level and difficulty only when configured in the institution's
    taxonomy.
-   `provenance: 'ai-suggested'`.
-   Confidence or evidence explanation where the provider supports it.
-   Review state.
-   Reviewer identity and timestamp after human review.

The teacher can accept, edit, or reject tags.

The system must not silently convert an AI-generated free-text label
into a controlled syllabus tag.

### 8.5 AI service architecture

The current repository has no server and no account. Do not place AI
provider API keys in browser code.

In hybrid mode, add a provider-neutral backend interface:

-   `POST /api/ai/generate-questions`
-   `POST /api/ai/tag-questions`

The exact backend framework is an owner decision. Keep the
browser-facing service provider-neutral:

`src/services/ai-provider.js`

The service must handle:

-   Authenticated user context.
-   Institution context.
-   Course/syllabus scope.
-   Request validation.
-   Provider selection on the server.
-   Model/version metadata.
-   Token/usage metering.
-   Timeout and retry limits.
-   Structured response validation.
-   Error reporting.
-   Rate limiting.
-   Audit trail.

Do not send student personal information to the AI provider. Do not
include roll numbers or student records in AI prompts.

### 8.6 AI base allowance and billing readiness

Record AI usage even while billing is disabled, so the system can later
enforce a base allowance without reconstructing historical usage.

A usage record may include:

``` js
{
  id,
  institutionId,
  userId,
  operation,                // 'generate-questions' | 'tag-questions'
  provider,
  model,
  requestId,
  inputTokens,
  outputTokens,
  totalTokens,
  occurredAt,
  billingState             // 'unmetered' | 'shadow-metered' | 'billable'
}
```

No charge is made while billing is disabled.

### 8.7 AI review workflow

1.  User selects the syllabus version.
2.  AI generates questions or tags.
3.  The response is schema-validated.
4.  Draft questions/tags are stored as pending.
5.  User reviews each question and its tags.
6.  User edits, accepts, rejects, or regenerates.
7.  Only approved question revisions can be selected for paper
    generation.

Regeneration must create a new draft revision; it must not overwrite an
approved question or a committed generation.

### 8.8 AI test suite

Tests must cover:

-   Valid structured AI response.
-   Invalid JSON or malformed response.
-   Unknown syllabus IDs.
-   Missing Section-B or Section-C.
-   Missing correct option.
-   Unsupported question type.
-   Provider timeout.
-   Rate limit.
-   Provider error.
-   Duplicate response IDs.
-   Unapproved AI content blocked from generation.
-   AI tags limited to selected syllabus vocabulary.
-   Teacher tag edits retained.
-   No API secret in browser bundle.
-   No student personal data in prompts.
-   Usage metering recorded without enabling billing.

------------------------------------------------------------------------

# PART V --- QUESTION REVIEW, DOCX PAPERS, SCRAMBLED SETS, KEYS, AND SHEETS

## 9. Teacher question review and paper composition

### 9.1 Review status

Use the existing status model:

-   `pending`
-   `approved`
-   `rejected`

Only `approved` questions may be used for a final paper.

### 9.2 Review controls

For every question, provide:

-   Accept.
-   Reject.
-   Edit.
-   Regenerate (AI-generated questions only, creating a new draft
    revision).
-   Review syllabus tags.
-   View source provenance.
-   View section assignment.
-   Preview the question as it will print.

Bulk actions:

-   Accept all clean rows.
-   Filter by issue type.
-   Filter by section.
-   Filter by syllabus tag.
-   Undo rejection where the original source is retained.
-   Show approved/rejected/pending counts.

Approval is blocked while blocking errors remain.

### 9.3 Paper composition

Before generation, the user chooses approved questions for:

-   Section-B.
-   Section-C.

The composition screen must show:

-   Number of selected questions per section.
-   Marks per question.
-   Total marks per section.
-   Overall marks.
-   Question types.
-   Syllabus coverage.
-   Tag coverage.
-   Duplicate or near-duplicate warnings.
-   Questions with unresolved tags.
-   Questions with pinned shuffle policies.

The system must validate that both sections contain at least one
approved question.

### 9.4 Paper review before persistence

The question paper is generated as a DOCX document in memory and shown
in a review screen before anything is committed.

The user can:

-   Accept.
-   Edit the composition or question content.
-   Regenerate the draft.
-   Return to question review.

No exam, key set, generation record, or generated artifact is committed
until the user confirms the final package.

------------------------------------------------------------------------

## 10. DOCX question-paper generation

### 10.1 Output contract

The generated question paper is a `.docx` file.

Every paper must contain:

1.  Institution name and logo snapshot.
2.  Exam title and relevant exam metadata.
3.  Class/course details.
4.  TEST ID.
5.  Set number (`01`--`99`).
6.  The set-specific seed, printed in a suitable footer or metadata
    area.
7.  Section-B.
8.  Section-C.
9.  Questions in the generated printed order.
10. Options in their generated printed order.
11. Marks per question and section totals as configured.
12. Any required student-facing instructions.
13. No answer key or correct-answer markings.

Section-B must precede Section-C.

### 10.2 Seed printing

The user explicitly requires the seed to be printed on the corresponding
question paper.

Print the set's exact stored seed. Do not print only a shortened display
token if that token cannot reproduce the actual seed.

The seed is reproducibility metadata, not an authentication secret. Do
not use it as a password, student identifier, or authorization token.

### 10.3 DOCX implementation boundary

Create a dedicated renderer, for example:

`src/services/question-paper-docx.js`

It receives a frozen render model and returns a DOCX `Blob`/byte array.

It must not:

-   Read IndexedDB.
-   Call an AI provider.
-   Mutate questions.
-   Generate random order during rendering.
-   Recompute answer keys independently.
-   Change section order.
-   Reassign item identities.

The renderer consumes the already-finalized `setMaps` and content
snapshot.

### 10.4 Formatting and international text

Test:

-   Unicode.
-   Urdu/Arabic RTL text.
-   Mixed RTL and LTR text.
-   Long stems.
-   Long options.
-   Tables.
-   Page breaks.
-   Section headings.
-   Marks alignment.
-   Logo sizing.
-   Footer seed and TEST ID.
-   Printing and Word opening.

The implementation must use a maintained DOCX generation library or a
controlled OOXML builder. Any new dependency must pass `npm run check`,
`npm run check-licenses`, `npm run build`, and the existing test suite.

### 10.5 DOCX round-trip tests

For every generated DOCX fixture:

-   Open the generated ZIP/OOXML structure.
-   Confirm all questions are present.
-   Confirm every question appears once.
-   Confirm Section-B precedes Section-C.
-   Confirm question order matches the stored set map.
-   Confirm option order matches the stored option map.
-   Confirm the TEST ID and exact seed are printed.
-   Confirm no correct answer is printed.
-   Confirm the institution snapshot is used.
-   Confirm the file opens in a compatible DOCX parser.

------------------------------------------------------------------------

## 11. Deterministic scrambled sets

### 11.1 Set-number range

A single exam may have between 1 and 99 generated sets.

Use the existing canonical set-number format:

-   `01`
-   `02`
-   ...
-   `99`

Use `normaliseSetNumber()` and `isValidSetNumber()`.

Do not use alphabetic set labels as the canonical key identifier.

### 11.2 TEST ID

All sets belonging to one exam share exactly the same TEST ID.

Use:

-   `deriveTestIdFromProfile()` when the existing exam profile provides
    `examType` and `examNumber`.
-   `normaliseTestId()` for validation.
-   `expectedTestId` on the existing exam record.

The TEST ID is fixed for the committed exam generation.

### 11.3 Section-order invariant

Every set must print:

1.  Section-B.
2.  Section-C.

Questions may be shuffled within Section-B and within Section-C.

Questions must never move from Section-B to Section-C or vice versa.

No question-order shuffle may interleave the two sections.

### 11.4 Question and option shuffle rules

Retain the Revision 3 shuffle protections:

-   Fisher--Yates only.
-   Sort stable input by `itemId` before shuffling.
-   Use stable item identities.
-   Preserve pinned options.
-   Keep TRUE/FALSE option order fixed.
-   Keep passage/reference groups together.
-   Never shuffle across sections.
-   Derive printed answer letters from option identity after the final
    option order is known.
-   Derive OMR columns from printed position through one shared
    `columnForPosition(p)` function.
-   Validate every set before persistence.

### 11.5 One stored seed per set

Every set receives its own seed.

Suggested set record within `generation.sets`:

``` js
{
  set: '01',
  testId: '123',
  seed: 2847163951,
  algorithmVersion: 'zedu-shuffle-v1',
  sourceVersion: 'sha256:...',
  questionOrder: [],
  optionOrders: {},
  keySetId: '...',
  questionPaperArtifactId: '...',
  bubbleSheetArtifactId: '...'
}
```

The seed is generated once when the draft generation is initialized and
remains fixed while the draft is edited.

Use a cryptographically strong browser/server random source for initial
seed creation. Do not use `Math.random()` as the sole source of
production generation seeds.

The deterministic shuffle implementation may reuse the repository's
seeded PRNG pattern only if its numeric seed domain and algorithm are
explicitly versioned and tested.

### 11.6 Exact reproducibility contract

A set is reproducible only when all of the following are identical:

-   Stored seed.
-   `algorithmVersion`.
-   Approved question content snapshot.
-   Approved question revisions.
-   Option identities and option content.
-   Syllabus/tag snapshot where it affects printed output.
-   Section assignment.
-   Shuffle policies.
-   Generation settings.
-   Renderer/template versions.

A seed alone is not sufficient to reproduce an edited or differently
versioned source.

### 11.7 Rebuild semantics: important distinction

The user requires the same TEST ID and seeds to reproduce the same sets.

Implement two distinct actions:

**A. Re-download/rebuild committed generation**

-   Uses the frozen `contentSnapshot`.
-   Uses the stored set seeds.
-   Uses the stored `algorithmVersion`.
-   Uses stored set maps and render settings.
-   Produces the same logical question and option order.
-   Does not read the current mutable question bank.
-   Does not alter the committed keys.
-   Must not create a second key mapping.

**B. Regenerate an uncommitted draft after edits**

-   Uses the same draft TEST ID and existing set seeds unless the user
    explicitly asks to create new seeds.
-   Uses the latest edited approved draft content.
-   Recomputes `sourceVersion`.
-   Recomputes question and option maps deterministically.
-   Rebuilds every paper, every key, and every bubble sheet.
-   Remains uncommitted until the user confirms.
-   Saves the complete new draft result in one final atomic commit.

If content changes, the output may change even though the seed is
unchanged. This is correct deterministic behaviour because the source
version changed.

### 11.8 Cross-set invariants

Before commit:

-   Every set contains the same required question multiset unless the
    owner explicitly approves a future variable-set design.
-   Section-B and Section-C both exist in every set.
-   Section order is preserved.
-   Every item appears exactly once per set.
-   Total marks are equal across sets.
-   Per-section marks are equal across sets.
-   Every choice answer resolves to an option.
-   Every generated answer key is complete.
-   Every OMR column is valid and unique.
-   Every set number is unique within the generation.
-   All sets share one TEST ID.
-   Every set has one stored seed.
-   Every set has one DOCX paper artifact.
-   Every set has one bubble-sheet artifact.

A failed invariant blocks commit.

------------------------------------------------------------------------

## 12. Answer keys and tags

### 12.1 One key per set

Generate exactly one canonical `keySet` per generated set.

The key must include:

-   `examId`
-   `set`
-   `testId`
-   `negative`
-   `negativeValue`
-   `questions`

### 12.2 Generated key question shape

Retain the original required fields and add metadata:

``` js
{
  id,                       // existing scoring/printed question identifier
  type,                     // existing QUESTION_TYPES value
  answerSheetColumn,        // derived from printed position
  answer,                   // final printed-order correct answer

  itemId,                   // stable question-bank identity
  section,                  // 'B' or 'C'
  subject,                  // existing subject field where applicable
  tags,                     // reviewed syllabus tag snapshot
  syllabusVersionId,
  sourceQuestionRevision
}
```

The existing scoring engine must continue to use the original fields and
ignore the additive metadata.

### 12.3 Tag snapshot on keys

Tags are copied from the reviewed question revision into the
corresponding key question record.

Do not store a pointer only and then resolve tags from the live question
bank at report time. A live question or syllabus edit must not alter the
tags associated with a historical exam.

### 12.4 CSV compatibility

The current answer-key CSV contract must remain backward-compatible.

If tags are exported to CSV, append an optional field such as
`tagsJson`; do not change the meaning or order of the existing required
columns.

The parser must:

-   Continue accepting the existing eight-column CSV.
-   Preserve old import behaviour when `tagsJson` is absent.
-   Parse valid tag JSON when present.
-   Reject malformed tag JSON with a clear row-level error.
-   Never require tags for legacy manual keys.

### 12.5 Key handoff

The generated keys are saved directly into the existing `keySets` store.
No manual transfer or re-import is required.

The generated key records must be consumable by:

-   Existing exam detail/key views.
-   Existing Quick Scan.
-   Existing `/scan` workflow.
-   Existing `selectKeyForSheet()`.
-   Existing `scoreResult()`.

Do not modify the scoring algorithm to understand AI tags, seeds, DOCX,
or generation records.

------------------------------------------------------------------------

## 13. Bubble-sheet generation and optional QR

### 13.1 Bubble sheet per set

Generate one bubble-sheet artifact per set.

Use the existing sheet-template and rendering services:

-   `src/services/sheet-templates.js`
-   `src/services/sheet-pdf.js`
-   Existing standard-sheet and ADM rendering services as applicable.

Do not create a parallel OMR geometry system.

Each set's bubble sheet must carry:

-   The shared TEST ID.
-   Its own set number.
-   The existing roll-number entry area, left blank for student
    completion.
-   Existing sheet metadata and template identifiers.
-   QR only when explicitly enabled.

The roll-number entry must remain available regardless of QR state.

### 13.2 QR default

QR is opt-in and disabled by default.

The UI must show a warning whenever the user enables QR:

> This QR code identifies this examination. If this bubble sheet is
> reused for another examination, the QR may carry incorrect exam
> information and may cause the sheet to be associated with the wrong
> exam. Enable QR only when these sheets will be used for this exam
> alone.

The user must explicitly confirm after seeing the warning.

### 13.3 QR payload

Reuse the existing Zedu metadata/QR contract wherever possible. Do not
create a competing metadata schema.

The QR payload may include an allowlisted exam metadata snapshot, for
example:

-   Application/schema identifier.
-   Institution identifier.
-   Exam identifier.
-   Generation identifier.
-   TEST ID.
-   Set number.
-   Class identifier.
-   Course/subject identifier.
-   Exam type/number.
-   Exam date, if present.
-   Sheet template identifier.

The payload must not include:

-   Roll number.
-   Student ID.
-   Student name.
-   Student personal information.
-   Authentication token.
-   AI provider credential.
-   Billing data.

The exact payload must be validated against the existing decoder before
implementation.

### 13.4 QR tests

-   QR disabled by default.
-   No QR data appears when disabled.
-   Enabling QR requires explicit confirmation.
-   QR payload excludes roll number and student information.
-   QR TEST ID and SET match the printed paper and key.
-   Existing decoder reads the generated QR.
-   Reused-sheet warning is visible and actionable.
-   Existing non-QR sheet workflows continue to pass.

------------------------------------------------------------------------

# PART VI --- ATOMIC PERSISTENCE, IMMUTABILITY, SEARCH, AND BILLING

## 14. Atomic generated-exam persistence

### 14.1 Required atomic unit

The user requires the following to save together or not at all:

-   Exam record and TEST ID.
-   Generated set definitions.
-   Per-set seeds.
-   Per-set question/option maps.
-   DOCX question papers.
-   Per-set answer keys.
-   Per-set bubble sheets.
-   Generation record.
-   Artifact manifest and checksums.
-   Ownership and institution/course snapshots needed by the existing
    app.

### 14.2 Database placement

All records in the atomic generated-exam commit must be in
`EvalBeeClone`.

The proposed `EvalBeeClone` migration v4 includes:

-   `questions`
-   `generations`
-   `generatedArtifacts`

`exams` and `keySets` already exist.

The `EvalBeeRecords` database remains the source of
institution/user/membership/assignment/syllabus context. Read that
context before commit and snapshot the relevant values into the
`EvalBeeClone` records.

Do not attempt a cross-database transaction.

### 14.3 `generatedArtifacts` store

Suggested record:

``` js
{
  id,
  generationId,
  examId,
  institutionId,
  ownerUserId,
  createdByUserId,
  set,
  artifactType,             // 'question-paper-docx' | 'bubble-sheet-pdf' | 'manifest'
  fileName,
  mimeType,
  blob,
  byteLength,
  sha256,
  createdAt,
  schemaVersion
}
```

Required indexes:

-   `byGeneration`
-   `byExam`
-   `byInstitution`
-   `byOwner`
-   `bySet`
-   `byArtifactType`

Binary artifacts must be included in backup and restore.

### 14.4 Generation record

Suggested record:

``` js
{
  id,                       // generationId
  examId,
  institutionId,
  ownerUserId,
  createdByUserId,
  subjectId,
  classId,

  status,                   // 'committed' after successful transaction
  handoffStatus,            // 'fed' after keys are in native keySets
  testId,
  setCount,
  sets: [
    {
      set,
      seed,
      algorithmVersion,
      sourceVersion,
      keySetId,
      questionPaperArtifactId,
      bubbleSheetArtifactId
    }
  ],

  syllabusVersionId,
  contentSnapshot,
  setMaps,
  templateChoice,
  qrEnabled,
  copyPlan,
  attemptCount,
  guardsReport,

  institutionSnapshot,
  classSnapshot,
  courseSnapshot,
  creatorSnapshot,

  manifest,
  createdAt,
  committedAt,
  schemaVersion
}
```

The record is immutable after commit except for explicitly permitted
non-content operational metadata such as an access timestamp or a
download audit record stored elsewhere.

### 14.5 Atomic save method

Add a dedicated database method, for example:

`EvalBeeClone.saveGeneratedExam({ exam, keySets, generation, artifacts })`

Expose it through the application controller, for example:

`App.saveGeneratedExam(payload)`

The method must:

1.  Validate all input records before opening the transaction.
2.  Validate that every set has a unique `set` value.
3.  Validate that all keys share the same `examId` and TEST ID.
4.  Validate that every key set has the corresponding paper and
    bubble-sheet artifact.
5.  Validate that the generation record references every key and
    artifact.
6.  Validate that no conflicting generated key mapping already exists
    for the same exam/TEST ID/SET.
7.  Prepare the exam record with `generationLocked: true` and
    `expectedTestId` set.
8.  Open one read/write transaction over all required `EvalBeeClone`
    stores.
9.  Queue the exam, key sets, generation record, and artifact writes in
    that transaction.
10. Abort on any conflict or write failure.
11. Return success only after transaction completion.

Do not use sequential calls to `createExam()`, `createKeySet()`,
`_write()`, or `updateAnswerKeysForExam()` and call the result atomic.

### 14.6 Conflict rule

Within one `examId`, a generated `(testId, set)` pair may map to only
one committed answer key.

A second generation attempting to save a different key for the same pair
must fail with a named conflict error.

The conflict error must identify:

-   `examId`
-   `testId`
-   `set`
-   Existing `generationId`, if available
-   Requested `generationId`

Do not silently replace the old key.

### 14.7 Storage-quota preflight

DOCX and PDF artifacts are binary data. Before opening the transaction:

-   Calculate artifact byte sizes.
-   Check available storage estimate where supported.
-   Apply an application-level maximum package size.
-   Show a clear storage warning if the package may exceed available
    quota.
-   Do not delete old exams or artifacts automatically.
-   If the transaction fails due to quota, preserve the uncommitted
    in-memory draft where possible and report the failure.

------------------------------------------------------------------------

## 15. Regeneration, editing, and immutable key handoff

### 15.1 Before commit

Before the atomic commit:

-   User may edit questions.
-   User may edit Section-B/Section-C composition.
-   User may change marks.
-   User may change approved tags.
-   User may regenerate AI drafts.
-   User may regenerate set maps.
-   User may regenerate DOCX papers and bubble sheets.
-   User may accept or reject the final preview.

All final outputs are rebuilt together before commit.

### 15.2 At commit

The atomic commit writes the native Zedu `keySets` records. This is the
handoff point.

After successful commit:

-   `handoffStatus = 'fed'`.
-   `generationLocked = true`.
-   The generation becomes immutable.
-   The exact answer-key mapping is fixed.
-   The same TEST ID and SET numbers cannot be reused for different keys
    within that exam.

### 15.3 After commit

The following actions are allowed:

-   Search and view.
-   Download the original artifacts.
-   Rebuild the original artifacts from the frozen snapshot.
-   Export the saved keys.
-   View generation metadata.
-   View scan and result data.

The following actions are blocked:

-   Editing the committed question content for that generation.
-   Replacing an answer key.
-   Changing a set's seed.
-   Changing a set's printed order.
-   Changing the TEST ID.
-   Reassigning a set number to different questions.
-   Regenerating different content under the same exam/TEST ID/SET
    mapping.

### 15.4 Question-bank edits after commit

A teacher may still edit the reusable question-bank item for future
exams.

That edit must:

-   Increment the question `rev`.
-   Preserve the committed generation snapshot.
-   Not mutate the old DOCX.
-   Not mutate the old key.
-   Not mutate the old bubble sheet.
-   Mark the live source as changed relative to the committed generation
    where useful.
-   Require a new exam identity/TEST ID for a new examination using the
    edited content.

Do not globally freeze a reusable question-bank item just because it was
used in one committed exam.

### 15.5 Correction after commit

Because the existing app has no key-version selector, a correction must
not overwrite the committed key under the same identity.

Default safe correction workflow:

1.  Mark the original exam as corrected/cancelled according to the
    existing exam lifecycle.
2.  Create a new exam record.
3.  Allocate a new valid TEST ID through the existing exam profile
    conventions.
4.  Generate new sets and keys.
5.  Distribute the corrected papers and sheets.

A future explicit key-version migration may change this policy, but it
must update scanning, key selection, results, and historical audit
together. Do not add a version field only to the new module and assume
the old app will enforce it.

------------------------------------------------------------------------

## 16. Search, retrieval, and reproducibility

### 16.1 Searchable entities

The teacher must be able to search their own:

-   Question bank.
-   Imported source papers.
-   AI-generated question drafts.
-   Approved questions.
-   Syllabus versions.
-   Generated examination papers.
-   Exam records.
-   TEST IDs.
-   Set numbers.
-   Seeds.
-   Answer keys.
-   Bubble sheets.
-   Generation records.
-   Past examination packages.

HOD/principal search is institution-scoped.

### 16.2 Search fields

At minimum, support:

-   Institution.
-   Owner/creator.
-   Class.
-   Course/subject.
-   Exam title.
-   Exam type.
-   Exam number.
-   TEST ID.
-   Generation ID.
-   Set number.
-   Creation date.
-   Syllabus version.
-   Question `itemId`.
-   Question text.
-   Tag/topic/chapter.
-   Generation status.

### 16.3 Retrieval rules

-   A search result must respect role and ownership scope.
-   Opening a generation must load its frozen record.
-   Re-downloading must use the saved artifact or the frozen snapshot.
-   It must not run a fresh shuffle.
-   The exact stored seed must be available to authorized users.
-   The seed must be displayed in generation details and printed on the
    corresponding paper.
-   A missing artifact must produce a named integrity error, not a
    silently regenerated substitute.

### 16.4 Integrity

Store SHA-256 hashes for generated artifacts and the canonical
generation snapshot.

On retrieval:

-   Verify stored artifact size and hash where practical.
-   Report mismatch.
-   Do not silently replace a corrupted artifact.
-   Offer rebuild from the frozen snapshot only when the stored
    generation data is complete and its `algorithmVersion` is supported.

------------------------------------------------------------------------

## 17. Billing --- designed, disabled

### 17.1 Feature flag

Billing is disabled by default.

Required configuration:

``` js
{
  billing: {
    enabled: false,
    mode: 'disabled',
    allowCheckout: false,
    allowUsageCharging: false
  }
}
```

The actual flag source should be server-controlled in hybrid mode. A
browser setting must not be able to enable paid operations by itself.

### 17.2 Billing options to support in the model

-   Annual subscription.
-   Per-set billing based on the number of questions marked/included.

Do not choose prices or activate collection in this implementation
tranche.

### 17.3 Billable categories

Prepare usage events for:

1.  Question-paper settings/generation when the new module is used.
2.  AI usage above the institution/user base allowance.
3.  Per-set question count.

Recommended per-set count:

`billableQuestionPlacements = sum(question count in each generated set)`

For example, 30 questions in each of 3 sets represents 90 question
placements for a per-set model, even though the bank contains 30 unique
items.

This is a proposed accounting definition and requires owner approval
before billing activation.

### 17.4 Suggested billing records

Prepare backend-side tables or equivalent records:

-   `billingPlans`
-   `institutionSubscriptions`
-   `usageLedger`
-   `billingFeatureFlags`

Suggested usage ledger fields:

``` js
{
  id,
  institutionId,
  userId,
  eventType,
  examId,
  generationId,
  setCount,
  uniqueQuestionCount,
  billableQuestionPlacements,
  aiInputTokens,
  aiOutputTokens,
  occurredAt,
  billingState
}
```

### 17.5 Disabled-mode behaviour

When billing is disabled:

-   No payment screen.
-   No checkout.
-   No payment provider calls.
-   No invoice creation.
-   No blocking due to unpaid balance.
-   No charge.
-   Usage may be recorded in shadow mode for future reconciliation.
-   All normal examination functions remain available subject to
    non-billing limits.

### 17.6 Billing activation gate

Billing can only be activated after owner approval of:

-   Annual subscription rules.
-   Per-set calculation.
-   Base AI allowance.
-   AI overage calculation.
-   Refund/cancellation policy.
-   Institution vs individual payer.
-   Tax and invoice requirements.
-   Payment provider.
-   Feature-flag rollout and rollback.

------------------------------------------------------------------------

# PART VII --- IMPLEMENTATION SEQUENCE, TESTS, AND ACCEPTANCE

## 18. Revised implementation sequence

Do not begin with DOCX generation or AI calls. Establish ownership and
storage contracts first.

### G0 --- Architecture and repository baseline

1.  Re-check local repository branch and HEAD.
2.  Re-run existing test/build/check commands.
3.  Confirm current `EvalBeeClone` and `EvalBeeRecords` schema versions.
4.  Confirm the current `key-selection.js` behaviour.
5.  Confirm the current `expectedTestId` and set-number helpers.
6.  Confirm existing exam and result record shapes.
7.  Decide hybrid backend vs restricted local-only release.
8.  Freeze the Revision 4 ownership and key-immutability rules.
9.  Record decisions before code changes.

**Exit gate:** owner-approved architecture decision; verified baseline;
no application code changed during the governance step.

### I0.1 --- Multi-user and institution schema

1.  Add `users` to `EvalBeeRecords`.
2.  Add `institutionMemberships`.
3.  Extend `teachingAssignments` without removing `teacherId`.
4.  Reuse `institutions`, `subjects`, `classes`, and `students`.
5.  Add required indexes.
6.  Migrate `teacher-primary` compatibly.
7.  Extend backup/restore.
8.  Add migration and access-model self-tests.

**Exit gate:** existing records remain readable; multi-user schema is
additive; no existing teacher workflow breaks.

### I0.2 --- Authorization boundary

1.  Add `authorization.js`.
2.  Add role and permission tests.
3.  Add institution and course assignment checks to application
    services.
4.  In hybrid mode, add backend authorization using authenticated
    identity.
5.  Ensure API ownership fields are derived server-side.
6.  Add cross-institution access-denial tests.
7.  Keep local-only mode visibly restricted.

**Exit gate:** no teacher can access an unassigned course or another
teacher's private records through an authorized service/API path.

### I0.3 --- Reusable institution/class/student setup

1.  Extend institution profile with reusable logo/name handling.
2.  Add class and student edit flows using existing stores.
3.  Add historical snapshot helpers.
4.  Ensure new exams snapshot institution/class/course values.
5.  Ensure result records preserve student display snapshots.
6.  Test that later master-record edits do not rewrite history.

**Exit gate:** setup data is reusable, and past exam/result records
remain historically stable.

### S1 --- Syllabus management and versioning

1.  Add `syllabi`.
2.  Add `syllabusVersions`.
3.  Add class/course scope.
4.  Add stable unit/chapter/topic/subtopic/learning-outcome IDs.
5.  Add teacher assignment permission checks.
6.  Add HOD/principal institution-wide access.
7.  Add draft/published/superseded lifecycle.
8.  Add immutable published-version tests.

**Exit gate:** syllabus can be entered class by class, versioned,
searched, and safely reused.

### Q1.1 --- Question-bank schema and ownership

1.  Add/extend `questions` in `EvalBeeClone`.
2.  Add owner/institution/course/class fields.
3.  Add stable `itemId` and `rev`.
4.  Add section B/C.
5.  Add provenance.
6.  Add syllabus tag snapshots.
7.  Add validation using existing question types.
8.  Extend backup/restore.
9.  Add ownership and schema self-tests.

**Exit gate:** one canonical question model supports imported and
AI-generated questions.

### Q1.2 --- CSV/XLSX/DOCX import

1.  Implement CSV adapter.
2.  Implement XLSX adapter using existing `exceljs`.
3.  Implement DOCX extraction adapter.
4.  Return one canonical question structure.
5.  Preserve original source and file hash.
6.  Add mapping and type confirmation.
7.  Add normalization preview.
8.  Add duplicate resolution.
9.  Add PDF unsupported error.
10. Add spreadsheet and DOCX fixture tests.

**Exit gate:** all three supported formats produce the same preview
model; PDF is rejected explicitly.

### Q1.3 --- AI generation and tagging

1.  Approve backend/provider boundary.
2.  Implement authenticated AI request service.
3.  Implement structured question-generation contract.
4.  Implement syllabus-tagging contract.
5.  Add request/response validation.
6.  Add token usage records.
7.  Add AI-generated provenance.
8.  Keep all AI output pending until human approval.
9.  Add provider failure and malformed-output tests.
10. Verify no provider secret is shipped to the browser.

**Exit gate:** AI-generated and imported questions share the same
canonical bank and review path.

### Q1.4 --- Review and approval

1.  Build question review view.
2.  Add accept/reject/edit/regenerate.
3.  Add tag review.
4.  Add Section-B/Section-C assignment.
5.  Add print preview.
6.  Add bulk clean-row approval.
7.  Block approval on validation errors.
8.  Add browser tests.

**Exit gate:** only approved questions and reviewed tags can be selected
for a paper.

### G1.1 --- Paper composition and deterministic sets

1.  Require both Section-B and Section-C.
2.  Validate section marks.
3.  Support 1--99 sets.
4.  Use existing `normaliseSetNumber`.
5.  Use one TEST ID for the exam.
6.  Use existing `deriveTestIdFromProfile`.
7.  Generate and store one seed per set.
8.  Shuffle within sections only.
9.  Preserve option/group shuffle policies.
10. Derive printed answer letters and OMR columns.
11. Persist no partial results during dry run.
12. Add golden and property-style tests.

**Exit gate:** two or more valid sets reproduce exactly from frozen
inputs and per-set seeds.

### G1.2 --- DOCX paper renderer

1.  Build renderer from frozen set maps.
2.  Include institution snapshot.
3.  Include exam metadata.
4.  Include TEST ID and set number.
5.  Print exact seed.
6.  Print Section-B then Section-C.
7.  Print options in final order.
8.  Omit answers.
9.  Validate DOCX output structure.
10. Test RTL/Unicode and long content.

**Exit gate:** each set has a valid DOCX matching the stored generation
map.

### G1.3 --- Bubble-sheet renderer and QR option

1.  Reuse existing OMR template selection.
2.  Generate one sheet per set.
3.  Print shared TEST ID.
4.  Print matching set number.
5.  Preserve blank roll-number entry.
6.  Add opt-in QR control.
7.  Show reuse warning.
8.  Reuse existing QR metadata schema.
9.  Test generated sheet through the existing decoder.

**Exit gate:** each set has a valid matching sheet; QR is disabled
unless explicitly confirmed.

### G1.4 --- Native Zedu adapter and atomic save

1.  Add `generatedArtifacts`.
2.  Add `generations`.
3.  Build all artifacts in memory.
4.  Build canonical native `keySets`.
5.  Add tag snapshots to key questions.
6.  Validate key collisions.
7.  Implement `saveGeneratedExam`.
8.  Persist exam, keys, generation, and artifacts in one transaction.
9.  Set `generationLocked` and `handoffStatus`.
10. Add failure-injection tests for every store write.
11. Confirm transaction abort leaves no partial exam/key/artifact
    records.

**Exit gate:** one commit writes all generated deliverables or none.

### G1.5 --- Existing application handoff

1.  Generated exam appears in existing exam list.
2.  Existing exam detail route opens it.
3.  Existing key library shows every generated set.
4.  Existing Quick Scan selects the correct set.
5.  Existing `/scan` selects the correct set.
6.  Existing scoring produces expected marks.
7.  Existing results persist under the correct `examId`.
8.  Manual exam creation still works.
9.  Manual key import still works.
10. Existing scoring and decoder source contracts remain unchanged.

**Exit gate:** generated and manual exams coexist in the same Zedu
application without regression.

### G1.6 --- Locking, search, and reproduction

1.  Add committed-generation lock checks.
2.  Prevent existing key editor paths from changing committed generated
    keys.
3.  Allow question-bank edits for future exams.
4.  Preserve old generation snapshots.
5.  Add search filters.
6.  Add artifact hash verification.
7.  Add exact re-download.
8.  Add correction/new-exam workflow.
9.  Add tests for duplicate TEST ID/SET conflicts.

**Exit gate:** a committed key mapping cannot be changed under the same
exam identity.

### B1 --- Billing readiness, disabled

1.  Add billing records or backend schema.
2.  Add feature flags.
3.  Add shadow usage ledger.
4.  Add per-set question-placement count.
5.  Add AI token usage records.
6.  Confirm all flags default to false.
7.  Test no payment call and no charge path while disabled.

**Exit gate:** billing is structurally prepared but cannot activate or
charge.

### G1.7 --- Browser smoke and release report

Run the full teacher workflow:

-   Sign in / choose institution.
-   Choose assigned course.
-   Select syllabus.
-   Import CSV/XLSX/DOCX or generate with AI.
-   Review questions and tags.
-   Compose Section-B and Section-C.
-   Generate sets.
-   Review DOCX preview.
-   Generate bubble sheets.
-   Confirm optional QR if desired.
-   Commit atomically.
-   Open existing exam detail.
-   Scan and grade.
-   Retrieve and re-download the generation.

Record actual test output and remaining limitations.

------------------------------------------------------------------------

## 19. Required integration acceptance matrix

  -------------------------------------------------------------------------
  ID                     Acceptance requirement     Verification
  ---------------------- -------------------------- -----------------------
  R4-001                 Teacher sees only own      Service/API
                         private papers, bank,      authorization tests
                         keys, and exams            

  R4-002                 Teacher can work only in   Assignment-denial tests
                         assigned courses           

  R4-003                 HOD/principal can view     Role tests
                         institution courses and    
                         records                    

  R4-004                 HOD/principal can add      Browser workflow
                         syllabus class by class    

  R4-005                 HOD/principal can generate Authorization + browser
                         for any institution course tests

  R4-006                 Existing institution       Institution profile
                         name/logo are reused       tests

  R4-007                 Past exams retain old      Historical snapshot
                         institution/class/course   tests
                         snapshots                  

  R4-008                 CSV import works           Import self-test

  R4-009                 XLSX import works          Import self-test

  R4-010                 DOCX import works          DOCX fixture tests

  R4-011                 PDF import is rejected     Unsupported-format test
                         clearly                    

  R4-012                 AI-generated questions     AI integration test
                         enter the same question    
                         bank                       

  R4-013                 AI tags use the selected   Tagging tests
                         syllabus version           

  R4-014                 Unreviewed AI output       Generation guard test
                         cannot enter a committed   
                         paper                      

  R4-015                 Every paper has Section-B  Schema and generation
                         and Section-C              tests

  R4-016                 Section-B precedes         DOCX structure test
                         Section-C                  

  R4-017                 Sets are numbered 01--99   Boundary tests

  R4-018                 All sets share one TEST ID Generation invariant

  R4-019                 Every set has its own      Generation schema test
                         stored seed                

  R4-020                 Exact seed is printed on   DOCX extraction test
                         its paper                  

  R4-021                 Same frozen                Golden test
                         inputs/seed/version        
                         reproduce same set         

  R4-022                 One answer key exists per  Persistence invariant
                         set                        

  R4-023                 Key format remains native  Existing key
                         Zedu format                serializer/parser tests

  R4-024                 Tags are stored with       Key persistence test
                         generated key questions    

  R4-025                 Bubble sheet exists for    Artifact manifest test
                         every set                  

  R4-026                 Roll number entry remains  Render inspection test
                         on bubble sheet            

  R4-027                 QR is off by default       UI and render test

  R4-028                 QR requires explicit       Browser test
                         warning confirmation       

  R4-029                 QR payload excludes roll   Payload schema test
                         number                     

  R4-030                 All generated artifacts    Failure-injection
                         save atomically            transaction test

  R4-031                 Search and retrieval       Authorization/search
                         respect ownership          tests

  R4-032                 Re-download uses frozen    Artifact hash test
                         generation snapshot        

  R4-033                 Post-handoff editing is    UI/service/store tests
                         blocked                    

  R4-034                 Question-bank edits do not Snapshot regression
                         mutate committed           test
                         generation                 

  R4-035                 Duplicate exam/TEST ID/SET Conflict test
                         key mapping is blocked     

  R4-036                 Existing manual exam       Regression test
                         creation remains           
                         operational                

  R4-037                 Existing manual key import Regression test
                         remains operational        

  R4-038                 Existing scan and scoring  Existing OMR/scoring
                         remain operational         suites

  R4-039                 Billing remains disabled   Feature-flag tests
                         by default                 

  R4-040                 No payment is attempted    Network/action test
                         while billing is disabled  

  R4-041                 Backup/restore includes    Backup round-trip
                         all new stores and binary  
                         artifacts                  

  R4-042                 Local-only mode does not   Configuration/release
                         claim secure multi-user    test
                         isolation                  
  -------------------------------------------------------------------------

------------------------------------------------------------------------

## 20. Required new/extended tests

Suggested test files:

-   `tests/user-membership-selftest.js`
-   `tests/authorization-selftest.js`
-   `tests/institution-snapshot-selftest.js`
-   `tests/syllabus-version-selftest.js`
-   `tests/question-schema-selftest.js`
-   `tests/question-import-selftest.js`
-   `tests/question-docx-import-selftest.js`
-   `tests/ai-question-generation-selftest.js`
-   `tests/ai-tagging-selftest.js`
-   `tests/question-review-selftest.js`
-   `tests/exam-generation-selftest.js`
-   `tests/question-paper-docx-selftest.js`
-   `tests/bubble-sheet-generation-selftest.js`
-   `tests/generated-exam-transaction-selftest.js`
-   `tests/generated-exam-lock-selftest.js`
-   `tests/generated-exam-search-selftest.js`
-   `tests/billing-disabled-selftest.js`

Use the repository's actual self-test runner conventions. Do not assume
Vitest is the authoritative runner merely because it is installed.

### 20.1 Atomic failure-injection matrix

Deliberately fail each of these writes in turn:

-   Exam write.
-   First key write.
-   Middle key write.
-   Last key write.
-   Generation write.
-   DOCX artifact write.
-   Bubble-sheet artifact write.
-   Manifest write.

After each forced failure, verify:

-   No generated exam is present.
-   No generated key is present.
-   No generation record is present.
-   No generated artifact is present.
-   Existing unrelated exams and keys are unchanged.
-   A retry with valid data succeeds.

### 20.2 Key-selection collision matrix

Test at least:

1.  Same exam, same TEST ID, same SET, same key --- allowed only as
    idempotent retrieval of the same committed generation.
2.  Same exam, same TEST ID, same SET, different key --- rejected.
3.  Same exam, same TEST ID, different SET --- allowed.
4.  Different exam IDs, same TEST ID and SET --- separate exam scopes;
    verify scan is launched in the correct exam context.
5.  Same exam, wrong scanned TEST ID, matching SET --- existing app
    warning/fallback behaviour remains understood and regression-tested.
6.  Same exam, missing SET --- existing fallback notice remains
    understood; the new generation must not depend on this path for
    normal sheets.
7.  Duplicate generated key records --- blocked before handoff.

------------------------------------------------------------------------

# PART VIII --- DECISIONS AND RELEASE GATES

## 21. Owner decisions required

### D-R4-01 --- Deployment architecture

Approve hybrid local-first plus backend authentication/authorization, or
restrict the first release to one local teacher workspace.

**Recommendation:** hybrid architecture if the school-level multi-user
requirements are intended for actual production use.

### D-R4-02 --- Course identity

Confirm that existing `subjects` and `subjectId` remain the canonical
course identity.

**Recommendation:** yes; avoid a duplicate course table in the first
migration.

### D-R4-03 --- Institution roles

Approve `teacher`, `hod`, and `principal` as initial role identifiers
and the permission matrix in Section 3.

### D-R4-04 --- Syllabus taxonomy

Approve syllabus-linked tags as the required tag model. Additional
analytic tags such as Bloom level and difficulty are optional controlled
fields where configured.

This supersedes the earlier requirement that all persistent tagging
remain blocked pending the old D-04 taxonomy debate.

### D-R4-05 --- DOCX parser and renderer dependencies

Approve the implementation AI to select a maintained DOCX import/export
dependency after checking:

-   Browser compatibility.
-   Bundle size.
-   License.
-   Unicode/RTL behaviour.
-   Table extraction.
-   Build/test compatibility.

No dependency may be added without updating the lockfile and passing
repository dependency/license checks.

### D-R4-06 --- AI provider and backend

Approve a provider-neutral server-side AI boundary. Provider selection
and API credentials remain server-side.

### D-R4-07 --- TEST ID and correction policy

Confirm that a committed exam cannot reuse the same exam identity, TEST
ID, and SET number for different answer keys.

**Recommendation:** enforce the lock and issue a new exam identity/TEST
ID for corrections.

### D-R4-08 --- QR payload

Approve the allowlisted QR metadata fields and the reuse warning. QR
remains off by default.

### D-R4-09 --- Billing calculation

Confirm that per-set billing counts question placements across sets, not
only unique bank items. Do not activate billing until rates and policies
are approved.

### D-R4-10 --- AI base allowance

Set the base allowance and overage calculation before billing
activation. Until then, only shadow usage records are permitted.

------------------------------------------------------------------------

## 22. Release gates

### Gate A --- Existing Zedu protected

-   Existing tests pass.
-   Existing manual exam workflow passes.
-   Existing answer-key import passes.
-   Existing scan and grading pass.
-   No scoring/decoder contract has been changed.

### Gate B --- Teacher preparation

-   Teacher can import CSV/XLSX/DOCX.
-   Teacher can generate questions from syllabus using approved AI
    service.
-   Teacher can review and approve questions/tags.
-   Teacher can prepare Section-B and Section-C.

### Gate C --- Deterministic production

-   Sets 01--99 supported.
-   One TEST ID per exam.
-   One seed per set.
-   Seeds printed.
-   DOCX papers match frozen set maps.
-   One key and one bubble sheet per set.
-   Optional QR works only after explicit confirmation.

### Gate D --- Native handoff

-   Atomic commit succeeds.
-   Generated exam appears in existing Zedu.
-   Existing scan and grading select the correct key.
-   Results are stored in the existing result model.
-   Duplicate key mapping is rejected.

### Gate E --- School-level rollout

-   Authentication is enabled.
-   Institution memberships work.
-   Teacher course assignments are enforced server-side.
-   HOD/principal institution access works.
-   Historical snapshots remain stable.
-   Cross-institution access is denied.

### Gate F --- Billing activation

Not part of the first release. Requires separate owner approval and
payment/legal configuration.

------------------------------------------------------------------------

## 23. Non-negotiable implementation rules for the local implementation AI

1.  Work on one numbered work item at a time.
2.  Re-check the local branch, HEAD, and file contents before changes.
3.  If the local repository differs from the baseline, stop and report
    drift.
4.  Do not edit scoring or scan-decoder contracts to accommodate the new
    module.
5.  Do not duplicate existing institution, subject, class, student,
    exam, or key-set stores.
6.  Do not create a parallel exam identity model.
7.  Do not store provider secrets in browser code.
8.  Do not claim secure multi-user access in local-only mode.
9.  Do not save a generated exam in multiple sequential writes and call
    it atomic.
10. Do not perform AI or document rendering inside an IndexedDB
    transaction.
11. Do not overwrite a committed key under the same exam/TEST ID/SET
    mapping.
12. Do not let current syllabus or question edits mutate a frozen
    generation.
13. Do not silently guess question types or syllabus tags.
14. Do not import PDF question sources.
15. Do not generate a paper missing Section-B or Section-C.
16. Do not shuffle across sections.
17. Do not omit the per-set seed from the paper.
18. Do not enable QR by default.
19. Do not activate billing.
20. Do not delete or rewrite historical records.
21. Do not remove the existing manual exam workflow.
22. Do not create decorative or non-functional controls.
23. Keep all user-visible text localized through the existing i18n
    pattern.
24. Use safe DOM text handling; do not inject untrusted source text with
    `innerHTML`.
25. Extend backup/restore and test all new stores and binary artifacts.
26. Do not commit or push unless separately authorized.

------------------------------------------------------------------------

## 24. Recommended first implementation session

Start with **G0 only**.

The G0 session must:

1.  Verify the current repository baseline.
2.  Verify the current local copies of `evalbee-clone.js`,
    `evalbee-records.js`, `key-selection.js`, `exam-metadata.js`,
    `results.js`, `app.js`, `idb.js`, and `package.json`.
3.  Confirm the local database versions.
4.  Confirm the exact key-selection behaviour.
5.  Confirm whether a backend/authentication layer already exists
    locally.
6.  Present the architecture choice in D-R4-01.
7.  Present the proposed migration/store plan.
8.  Make no application-code changes.

Do not start I0.1 until the owner approves the G0 findings and
architecture decision.

------------------------------------------------------------------------

# APPENDIX A --- COMPLETE REVISION 3 DOCUMENT (FULL CONTENT RETAINED)

The following is the complete Revision 3 implementation plan, preserved
unchanged as the previous baseline. It is retained for traceability and
for requirements that Revision 4 does not supersede.

------------------------------------------------------------------------

# Zedu × Exam Platform --- Master Integration Implementation Plan

**Document version:** Rev 3 --- implementation-ready integration
edition\
**Prepared:** 9 December 2026\
**Target repository:** `onlinezubair2/zedu`\
**Target branch:** `main`\
**Verified HEAD:** `3523dcc45f13913ebafd65314864dfdd69815bb8`\
**Status:** Proposed implementation specification --- owner approval
required before repository changes\
**Source proposal:** `Zedu_v3_Integration_Plan (1).md` (all 591 source
full original source content is included in Appendix D; Markdown
formatting is normalized in this combined document)\
**Companion control document:**
`Exam_Platform_Master_Project_Plan_v3_Implementation_Roadmap.md`\
**Primary implementation audience:** a local implementation AI working
in short, independently verifiable steps under owner supervision.

------------------------------------------------------------------------

## Document control and preservation guarantee

This edition improves the source proposal by adding an implementation
operating contract, verified repository-specific integration seams,
explicit transaction and route guidance, smaller implementation steps,
per-step verification, failure handling, and a hand-off protocol.

**No requirement from the supplied proposal has been intentionally
removed, compressed, or discarded.** Its complete original
contents---including Sections 0--14 and Appendices A--C, all tables,
decision points, risk items, review traceability, and evidence
references are included in Appendix D with Markdown formatting
normalized. If a clarification in this Rev 3 front matter conflicts with
an ambiguous implementation shorthand in the retained proposal, apply
the explicit Rev 3 clarification and record the resulting implementation
decision in `DECISIONS.md`.

This document is an implementation specification, not permission to
modify GitHub. The owner reviews and executes local changes. The
implementation AI must not commit, push, or alter remote repository
state unless separately authorized.

## How the implementation AI must use this plan

1.  Read Sections 1--5 of this Rev 3 edition before touching code.
2.  Read the corresponding original section in Appendix D before
    implementing an E-item. Appendix D retains the complete source
    rationale and requirements.
3.  Work on **one numbered work item per implementation session**. Do
    not implement the entire module in one pass.
4.  At the beginning of each work item, inspect the current local
    repository---not just this document---and confirm that the named
    files, exports, schemas, route names, and tests still match.
5.  If the local repository differs from the verified HEAD or from this
    document, stop and report the exact discrepancy. Do not force the
    plan onto a changed codebase.
6.  Implement the smallest coherent change, add tests in the same step,
    run the relevant checks, and stop at the work-item boundary.
7.  Report exact changed paths, test commands actually run, pass/fail
    counts, unresolved warnings, and any decision needed from the owner.
8.  Never claim a check passed unless the command was actually executed
    and its output inspected.
9.  Do not commit or push. The owner controls review and Git operations.

### Required response format after each implementation step

The implementation AI must return a concise terminal report in this
structure:

``` text
WORK ITEM: E1.x — <name>
STATUS: PASS | PARTIAL | BLOCKED
FILES ADDED:
FILES MODIFIED:
FILES DELETED: (normally none)
DATABASE / ROUTE / API CHANGES:
TESTS ADDED:
COMMANDS RUN:
RESULTS:
WARNINGS / LIMITATIONS:
OWNER DECISION REQUIRED:
NEXT SAFE WORK ITEM:
```

The implementation AI must not mark an item `DONE` merely because files
were created. Completion requires its acceptance criteria, relevant
regression tests, and required repository checks to pass.

------------------------------------------------------------------------

# 1. Integration objective and non-negotiable architecture

## 1.1 Product outcome

Integrate the exam-production module into Zedu so a teacher can:

1.  Open or create an exam using the existing exam workflow.
2.  Import a supported digital question source (`.csv` or `.xlsx`).
3.  Confirm the detected column mapping and import interpretation.
4.  Review normalized questions, source text, validation errors,
    warnings, and shuffle policies.
5.  Accept, reject, or edit individual questions; bulk-accept only clean
    rows.
6.  Generate at least two deterministic paper sets from approved
    questions.
7.  Compare the generated sets before saving.
8.  Save a frozen generation record and matching canonical answer keys.
9.  Download a complete ZIP package containing student-facing question
    papers and OMR sheets plus teacher-only keys and reproducibility
    metadata.
10. Re-download the exact historical generation without silently
    reshuffling or changing its content.
11. Use the resulting answer keys in the existing Quick Scan, scan,
    grading, results, and reporting workflows without changing their
    scoring or recognition contracts.

## 1.2 Existing application architecture must remain intact

The repository is a local-first browser application:

-   Vanilla JavaScript ES modules (ES2022), Vite.
-   No server, user account, telemetry, or cloud dependency.
-   `EvalBeeClone` is the authoritative database for exams, answer keys,
    and results.
-   `EvalBeeRecords` stores academic/register context and frozen sheet
    templates.
-   Views are loaded through the route registry and derive from the
    repository's `View` base class.
-   Views request mutations through `App` methods; views do not write
    directly to IndexedDB.
-   Pure parsing, validation, generation, scoring, and serialization
    logic belongs in services/utilities, not DOM views.
-   UI strings must use `t(key)` from `src/utils/i18n.js`; English
    strings belong in `src/i18n/en.js`.
-   User-controlled text must be inserted with `textContent` or the
    existing safe `createElement` pattern. Do not interpolate imported
    content into `innerHTML`.
-   Existing PWA/offline and local-data behaviour must be preserved.

## 1.3 The existing canonical answer-key model is the integration boundary

The new generation engine must produce the exact canonical answer-key
structure already consumed by the application.

The existing serializer in `src/services/answer-key-csv.js` defines the
canonical set-level shape:

``` js
{
  set: '01',
  testId: null,
  negative: false,
  negativeValue: null,
  questions: [
    {
      id: 1,
      type: 'MCQ_4',
      answerSheetColumn: 1,
      answer: 'B'
    }
  ]
}
```

The persisted key-set record is currently created through
`EvalBeeClone.createKeySet(keySet)` and contains:

``` js
{
  id,
  examId,
  set,
  testId,
  negative,
  negativeValue,
  questions,
  createdAt
}
```

The generation feature is a **new producer** of this existing canonical
model. It is not a new grading model.

**Do not modify** the meaning or shape of the canonical `sets` array,
the existing answer-key CSV columns, or the downstream scan/scoring
contracts. Generated question content and generation metadata live in
the new `questions` and `generations` stores. Per-set answer keys remain
canonical `keySets`.

## 1.4 Critical red-lines

The following existing modules/contracts are regression-protected:

-   `src/services/scoring.js` --- including `scoreResult`,
    `markForIncorrect`, and existing numerical comparison behaviour.
-   `src/services/key-selection.js` --- including `selectKeyForSheet`
    and `createBatchKeyContext`.
-   `src/services/scan-decoder.js`.
-   `src/services/adm-reader.js`.
-   `src/services/answer-key-csv.js` --- existing `ANSWER_KEY_COLUMNS`
    and canonical serializer/parser contract.
-   Existing `keySets` persistence shape.
-   Existing sheet geometry, QR payloads, template IDs, recognition
    thresholds, and scanner pipeline.
-   Existing result persistence and reporting behaviour.

A work item may add tests around these areas but must not rewrite them
to accommodate the new module. If a real incompatibility is discovered,
stop and submit a decision proposal before changing a red-line.

------------------------------------------------------------------------

# 2. Repository verification and exact integration seams

The following names were checked against `main` at the verified HEAD
above. They are the repository vocabulary the implementation AI should
use. Re-check locally at the beginning of each work item because the
branch may advance.

## 2.1 Relevant existing files and responsibilities

  -----------------------------------------------------------------------------------------------------------------
  Repository path                         Existing responsibility                        How the new module uses it
  --------------------------------------- ---------------------------------------------- --------------------------
  `package.json`                          Vite scripts and installed dependencies        Reuse current
                                                                                         dependencies; no
                                                                                         dependency additions are
                                                                                         planned

  `src/db/evalbee-clone.js`               `EvalBeeClone`, `STORES`, `MIGRATIONS`, exams, Add `questions` and
                                          `keySets`, results                             `generations`; add focused
                                                                                         question/generation
                                                                                         persistence methods

  `src/db/migration-runner.js`            `Database`, additive migration runner,         Keep existing single-store
                                          `_read`, `_write`, `dump`, `restore`           methods stable; use the
                                                                                         existing transaction
                                                                                         primitive carefully for
                                                                                         atomic multi-store writes

  `src/db/idb.js`                         `withTransaction(db, storeNames, mode, fn)`;   Use the second `tx`
                                          callback receives `(firstStore, tx)`           argument to access both
                                                                                         `keySets` and
                                                                                         `generations` in one
                                                                                         transaction

  `src/db/backup.js`                      `exportBackup`, `importBackup`,                Confirm new stores are
                                          `validateBackupTables`, `restoreWithRollback`  automatically included
                                                                                         through `db.def.stores`;
                                                                                         extend tests and reference
                                                                                         validation only if
                                                                                         required

  `src/services/answer-key-csv.js`        `ANSWER_KEY_COLUMNS`, `parseAnswerKeyCsv`,     Use as the canonical
                                          `serializeAnswerKeyCsv`,                       answer-key format; do not
                                          `roundTripAnswerKeyCsv`                        add question-bank columns
                                                                                         to this existing schema

  `src/services/answer-key-import.js`     `SUPPORTED_FORMATS`, `detectFormat`, header    Mirror the import
                                          mapping, normalization, preview issues         pipeline's pure-service
                                                                                         separation and
                                                                                         error/warning model

  `src/services/answer-key-template.js`   `buildAnswerKeyTemplateCsv`,                   Mirror its
                                          `buildAnswerKeyTemplateXlsx`,                  template-generation
                                          `TEMPLATE_STARTER_ROWS`,                       conventions in a separate
                                          `ANSWER_KEY_COLUMN_HELP`                       question template service

  `src/components/answer-key-editor.js`   Editable answer-key grid and working-copy      Reuse interaction patterns
                                          behaviour                                      where appropriate; do not
                                                                                         repurpose it as a question
                                                                                         editor

  `src/views/quick-scan-view.js`          Answer-key                                     Preserve existing
                                          template/import/preview/library/editor         workflow; E2 refinements
                                          workflow                                       remain isolated

  `src/views/exams/exam-detail-view.js`   Exam detail, answer-key list, scan/sheet       Add an additive
                                          navigation                                     question-bank/generation
                                                                                         panel and actions

  `src/views/exams/exam-form-view.js`     Exam creation/editing                          Read exam metadata; do not
                                                                                         overload the exam form
                                                                                         with bulk question editing

  `src/views/exams/exam-key-view.js`      Existing manual answer-key entry               Leave intact; it remains a
                                                                                         supported alternative to
                                                                                         generated keys

  `src/routes/index.js`                   Exact-path route registry with lazy            Register the two new exam
                                          `component` imports                            routes

  `src/app.js`                            `App` controller; view-facing mutation/access  Add thin
                                          methods                                        question/generation
                                                                                         methods here; views call
                                                                                         `this.app.*`

  `src/utils/router.js`                   `View`, route navigation, query context,       New views extend `View`,
                                          `createElement` helpers                        use `this.ctx.query`,
                                                                                         `this.app`, and existing
                                                                                         DOM helpers

  `src/utils/types.js`                    `BUILTIN_QUESTION_TYPES`,                      Reuse the existing
                                          `validateQuestionType`, `isChoiceQuestion`     question-type vocabulary;
                                                                                         do not invent duplicate
                                                                                         type constants

  `src/utils/exam-metadata.js`            `normaliseSetNumber`, `normaliseTestId`        Reuse canonical set/Test
                                                                                         ID normalization

  `src/utils/i18n.js`                     `t`, locale/catalog lookup                     All user-visible text must
                                                                                         use `t()`

  `src/i18n/en.js`                        English translation catalog                    Add `questions.*`,
                                                                                         `generation.*`, and
                                                                                         relevant validation keys

  `src/app.css`                           Shared application styles                      Add scoped styles for
                                                                                         question
                                                                                         import/review/generation
                                                                                         UI

  `src/services/sheet-templates.js`       `listTemplates`, `getTemplate`,                Discover supported sheet
                                          `renderTemplate`, `getTemplateMap`             templates and render
                                                                                         through the existing
                                                                                         facade

  `src/services/sheet-pdf.js`             `canvasToSheetPdf`, `canvasToSheetPdfBlob`,    Use existing sheet PDF
                                          sheet PDF export                               pipeline; add
                                                                                         deterministic metadata
                                                                                         only in a
                                                                                         backward-compatible way

  `src/services/standard-sheets.js`       EVB sheet presets and question limits          Validate selected template
                                                                                         limits before
                                                                                         generation/package build

  `src/services/adm-sheet.js` /           ADM geometry and rendering                     Continue through the
  `src/services/adm-renderer.js`                                                         existing template
                                                                                         facade/renderer; do not
                                                                                         fork geometry

  `src/services/download.js`              `downloadBlob`                                 Use the existing
                                                                                         deferred-revoke download
                                                                                         helper

  `src/services/item-analytics.js`        `computeItemStats`                             Keep existing statistics
                                                                                         unchanged in E1; extend
                                                                                         only in the later E5
                                                                                         tranche

  `src/services/audit-sample.js`          `mulberry32` seeded PRNG                       Reuse the known PRNG
                                                                                         implementation/pattern,
                                                                                         but isolate
                                                                                         exam-generation streams
                                                                                         and algorithm versioning
  -----------------------------------------------------------------------------------------------------------------

## 2.2 Exact current application APIs

The verified `App` controller exposes these existing exam/key methods:

``` js
createExam(exam)
getAllExams()
updateExam(exam)
deleteExam(id)
createAnswerKey(keySet)
listAnswerKeys(examId)
deleteAnswerKey(id)
updateAnswerKeysForExam(examId, sets)
getKeySet(id)
getKeySetsByExam(examId)
```

The existing database method is:

``` js
EvalBeeClone.createKeySet(keySet)
```

There is **no** `saveKey()` method in the verified `App` controller or
`EvalBeeClone` source. Where the retained proposal uses shorthand such
as `createKeySet`/`saveKey`, implementation must use the actual existing
names above or add a clearly named new method with a matching App
wrapper.

**Do not use `App.updateAnswerKeysForExam()` for generation
persistence.** Its current implementation deletes existing keys and
writes replacement keys sequentially. It is not an atomic multi-store
generation commit and is not suitable for the new generation-history
contract.

## 2.3 Route naming correction

The verified `ROUTES` registry currently contains:

-   `/exams`
-   `/exams/create`
-   `/exams/edit`
-   `/exams/detail`
-   `/exams/key`

It does not yet contain the new import/review routes. Add exact pathname
entries:

``` js
'/exams/import': {
  name: 'exams/import',
  title: t('questions.import.title'),
  component: () => import('../views/exams/question-import-view.js'),
},
'/exams/review': {
  name: 'exams/review',
  title: t('questions.review.title'),
  component: () => import('../views/exams/question-review-view.js'),
},
```

Navigate with query strings, for example:

``` js
this.app.routeTo(`/exams/import?id=${encodeURIComponent(exam.id)}`);
this.app.routeTo(`/exams/review?id=${encodeURIComponent(exam.id)}`);
```

The route registry matches pathname separately from query parameters. Do
not create route keys containing `?id=`.

## 2.4 IndexedDB migration and transaction clarification

The current `EvalBeeClone` is at version `3`. Version `4` is the next
planned schema version.

The current `Database` base class exposes `_read(name, fn)` and
`_write(name, fn)` for **one object store at a time**. Keep that
contract intact.

The lower-level helper in `src/db/idb.js` is:

``` js
withTransaction(db, storeNames, mode, fn)
```

It accepts one or more store names. Its callback receives the first
store as its first argument and the actual transaction as its second
argument:

``` js
withTransaction(this.db, ['keySets', 'generations'], 'readwrite', (firstStore, tx) => {
  const keySetsStore = tx.objectStore('keySets');
  const generationsStore = tx.objectStore('generations');
  // Queue all put/delete requests synchronously before returning.
});
```

For E1.4, add a dedicated method such as
`EvalBeeClone.saveGeneratedExam({ keySets, generation })` (final name
may be recorded in D-071) that writes all generated `keySets` and the
`generations` record in **one** IndexedDB read-write transaction. It
must not call `createKeySet()` repeatedly and then write the generation
separately.

Important IndexedDB rule: do not `await` unrelated asynchronous work
inside an active transaction callback. Validate and prepare all records
before opening the transaction; queue all `put()`/`delete()` requests
synchronously inside it; let `withTransaction` await transaction
completion. A transaction abort must leave neither new keys nor a
generation record.

## 2.5 Backup and restore integration

`Database.dump()` iterates `this.def.stores`; `Database.restore()`
iterates the same definitions. Therefore, adding `questions` and
`generations` to `EvalBeeClone.STORES` makes them part of normal
database backup/restore automatically.

Required verification:

1.  Export a backup with questions and generation history.
2.  Confirm `tables.questions` and `tables.generations` are arrays.
3.  Restore into a clean test database and verify both stores' records.
4.  Verify existing `exams`, `keySets`, `results`, `sheetImages`, and
    `reviewCrops` survive the migration/backup round trip.
5.  Confirm legacy backups that do not contain the new stores still
    import safely.
6.  Do not change `backupVersion` merely because new stores are included
    unless a real backup-format incompatibility is introduced and
    separately decided.

## 2.6 UI and service conventions

-   New views extend `View` from `src/utils/router.js`.
-   New views use `this.ctx.query?.id` to obtain the exam ID.
-   New views call `this.app.*` methods; they do not import or open
    `EvalBeeClone`.
-   New services are pure wherever possible: input in, normalized
    output/issues out; no DOM and no IndexedDB.
-   UI strings go into `src/i18n/en.js` and are read with `t()`.
-   Use the existing `this.createElement()` helper and `textContent` for
    imported question text.
-   Use the existing `downloadBlob()` helper for browser downloads.
-   Keep the route's component import lazy.
-   Keep CSS selectors namespaced (for example `.question-import__...`,
    `.question-review__...`, `.generation__...`) to avoid changing
    existing layouts.
-   Ensure keyboard operation, visible focus, labels for inputs,
    meaningful button text, and responsive layouts.
-   For RTL/non-Latin question content, preserve source Unicode and set
    `dir="auto"` on question-content containers.

------------------------------------------------------------------------

# 3. Data contracts to freeze before implementation

The following data shapes are the implementation contract to take to the
owner for approval as D-071. If the owner changes a field or enum,
update the decision record and this plan before code is written.

## 3.1 Question record

The original proposal's question schema is preserved in Appendix D §5.1.
This section makes the field semantics explicit.

``` js
{
  itemId: 'item-<stable-id>',
  examId: 'exam-<id>',
  status: 'pending', // 'pending' | 'approved' | 'rejected'
  type: 'MCQ_4',     // validated against BUILTIN_QUESTION_TYPES
  stem: 'Question stem',
  options: [
    { optionId: 'opt-<stable-id>', defaultLabel: 'A', text: 'Option text' }
  ],
  answerOptionIds: ['opt-<stable-id>'],
  shuffle: {
    options: 'free', // Rev 3 canonical enum: 'free' | 'pinned' | 'none'
    pinReason: null,
    groupId: null
  },
  rev: 1,
  marks: 1,
  section: 'Section 1',
  subject: null,
  selection: null,
  digits: null,
  decimalPlaces: null,
  invalid: false,
  difficultyTag: null, // teacher estimate only; not computed difficulty
  source: {
    file: 'source.xlsx',
    format: 'xlsx',
    rowIndex: 2,
    raw: {}
  },
  provenance: 'teacher',
  createdAt: 0,
  updatedAt: 0
}
```

### Field rules

-   `itemId` is stable identity. It is not a position, question number,
    set number, or content hash.
-   `optionId` is stable option identity. It must survive edits and
    re-imports when the teacher template ID is retained.
-   `defaultLabel` is the source/default label only. A generated set's
    printed letter is derived from its `optionOrder`.
-   `answerOptionIds` stores correct option identity, never A/B/C/D
    letters.
-   `shuffle.options` has three explicit meanings:
    -   `free`: option order may be shuffled.
    -   `pinned`: option order is preserved because semantic references
        make reordering unsafe.
    -   `none`: option order is fixed by question type/policy (for
        example TRUE_FALSE).
-   This three-value enum resolves an ambiguity in the Rev 2 source
    shorthand, which initially wrote `'free'|'none'` but later required
    a distinct `pinned` state. Do not overload `none` to mean both a
    type rule and an import-detected semantic pin.
-   `groupId` identifies questions that must move as one block (shared
    passage/reference set). A group must be validated as contiguous or
    explicitly normalized before generation.
-   `rev` increments whenever an approved record is edited. Pending
    edits before first approval need not increment the approved revision
    counter.
-   `difficultyTag` is a teacher estimate and must not be confused with
    computed item difficulty in `item-analytics.js`.
-   `source.raw` retains the original row/cell values for audit/review.
    Do not discard it after normalization.
-   `marks`, `section`, `subject`, `selection`, `digits`,
    `decimalPlaces`, and `invalid` must be validated against actual
    scoring/type rules before approved questions can generate keys.

## 3.2 Generation record

``` js
{
  generationId: 'generation-<stable-id>',
  examId: 'exam-<id>',
  createdAt: 0,
  seed: 0,
  algorithmVersion: 'zedu-exam-generation-v1',
  sourceVersion: '<sha256-of-canonical-approved-question-snapshot>',
  setSeeds: {},
  setMaps: {},
  contentSnapshot: [],
  templateChoice: {},
  copyPlan: {},
  attemptCount: {},
  guardsReport: {}
}
```

The exact nested shape of `setSeeds`, `setMaps`, `templateChoice`,
`copyPlan`, `attemptCount`, and `guardsReport` must be documented in
code comments and a fixture before E1.4 is marked complete. A generation
record must be sufficient to re-render the same question papers and OMR
sheets without consulting mutable current question-bank rows.

### Canonical `sourceVersion`

Build canonical JSON from approved question records sorted by `itemId`,
with object keys emitted deterministically. Exclude non-semantic
volatile fields such as `updatedAt` only if the owner-approved
definition explicitly says they do not change exam content; document
that choice. Include every field that can alter printed question
content, answer mapping, marks, section order, or shuffle policy.

Use a dedicated canonical-serialization function and a SHA-256 helper.
Do not use ordinary `JSON.stringify()` over IndexedDB retrieval order
and call it canonical. If hashing uses Web Crypto, isolate the async
digest from the pure canonical serialization function.

### Algorithm versioning

-   Define a literal `algorithmVersion` constant in one module.
-   Every persisted generation records it.
-   Re-download must refuse an unknown algorithm version if the stored
    record cannot be rendered safely.
-   A known old algorithm version must remain supported by a
    version-specific renderer or be explicitly declared
    non-re-downloadable with a clear error. Never silently run a
    historical generation through the latest algorithm.
-   Any intentional algorithm change that can alter set order, option
    order, mapping, package bytes, or printed output requires a new
    algorithm version and an updated golden fixture.

------------------------------------------------------------------------

# 4. Implementation work sequence --- one independently runnable step at a time

## 4.1 Phase G0 --- Governance and baseline lock (source proposal Section 4)

**Objective:** adopt the plan into Zedu's governance system before
feature implementation.

### Step G0.1 --- Confirm the local baseline

1.  Run `git status --short --branch`.
2.  Run `git rev-parse HEAD`.
3.  Confirm the current branch and commit against the owner-approved
    baseline.
4.  Run the baseline commands listed in `package.json` and
    `PROGRESS.md`.
5.  Record actual output; do not copy historical pass counts from this
    plan.
6.  Stop if the working tree contains unrelated changes. Do not stash,
    reset, clean, or overwrite them.

### Step G0.2 --- Add the plan documents

Add the approved source documents and this plan using the filenames
specified by the governance adoption section in Appendix D §4. Do not
create duplicate plan files if the owner has already added them under
another approved path.

### Step G0.3 --- Reconcile `PROGRESS.md`

1.  Compare every stale P2/P3 board row against the corresponding
    session log and validation entry.
2.  Change a row to `done` only when a recorded command/session supports
    it.
3.  Reconcile P1.1, P1.5, P1.6 acceptance checkboxes against their
    recorded evidence.
4.  Preserve the append-only session history.
5.  Do not infer a completion date from memory; use the repository's
    session record.

### Step G0.4 --- Reconcile `DECISIONS.md`

1.  Inspect the latest decision ID before appending.
2.  Add the missing D-068 retro-record without renumbering D-069.
3.  Add D-070 only after the owner approves the adoption/two-track
    scope.
4.  Add D-071 only after the owner approves the question and generation
    contracts.
5.  Do not pre-decide D-04, D-05, D-06, D-09 residual, or D-10.

### Step G0.5 --- Browser smoke for the existing Quick Scan answer-key workflow

Run the existing supported browser verification path against
`/quick-scan` and cover:

-   template download,
-   CSV/XLSX file selection,
-   import preview,
-   validation errors,
-   save disabled when errors exist,
-   explicit save confirmation,
-   duplicate resolution,
-   saved-key library,
-   editor changes,
-   unsaved edits retained when switching sets.

If the current smoke harness cannot execute this path, record the exact
failure and environment. Do not claim the UI gate is closed by a
self-test alone.

### Step G0.6 --- Adoption session close-out

Update `PROGRESS.md`, `Work_Log.md`, and the append-only session log.
Record that this step was documentation/governance only and that no
application code changed.

**Exit gate:** governance documents are adopted, the board is truthful,
the decision gap is repaired, and the existing Quick Scan workflow has a
recorded browser result.

------------------------------------------------------------------------

## 4.2 E1.1 --- Question bank data model and migration v4

**Objective:** create persistent question and generation stores without
altering existing records.

### Files

-   Modify: `src/db/evalbee-clone.js`
-   Modify only if required: `src/db/backup.js`
-   Add: `src/utils/question-schema.js`
-   Add: `tests/question-bank-selftest.js`
-   Modify: `tests/run-tests.mjs` if the runner uses an explicit suite
    registry.

### Implementation sequence

1.  Re-open `src/db/evalbee-clone.js`, `src/db/migration-runner.js`,
    `src/db/idb.js`, and `src/db/backup.js`.
2.  Confirm the database version is still `3`. If it is already `4` or
    higher, stop and design the next additive migration; never
    downgrade.
3.  Add `questions` to `STORES` with keyPath `itemId` and an index on
    `examId` (name it `byExam`).
4.  Add `generations` to `STORES` with keyPath `generationId` and an
    index on `examId` (name it `byExam`); add any additional index only
    when a query requires it.
5.  Add migration
    `{ to: 4, name: 'exam-question-bank-and-generations', upgrade() {} }`.
    Store creation is handled by `applyStores()` before migrations. Do
    not attempt asynchronous seeding in `onupgradeneeded`.
6.  Set `EvalBeeClone`'s declared version to `4`.
7.  Add pure validators to `src/utils/question-schema.js`:
    -   validate question object shape;
    -   validate required `itemId`, `examId`, `status`, `type`, and
        `stem`;
    -   validate `status` enum;
    -   validate `type` against `BUILTIN_QUESTION_TYPES` /
        `validateQuestionType`;
    -   validate options for choice types;
    -   reject duplicate `optionId`;
    -   reject duplicate option text after the agreed normalization;
    -   ensure every `answerOptionIds` entry exists in `options`;
    -   reject duplicate answer IDs unless the type supports multiple
        correct options;
    -   validate `shuffle` enum and group metadata;
    -   validate marks and type-specific numeric fields;
    -   return structured errors rather than throwing for ordinary
        invalid input.
8.  Add focused database methods for:
    -   `createQuestion(question)`;
    -   `getQuestion(itemId)`;
    -   `getQuestionsByExam(examId)`;
    -   `updateQuestion(question)`;
    -   `deleteQuestion(itemId)` only if deletion is permitted by
        lifecycle rules;
    -   generation retrieval/listing methods needed by E1.4/E1.5.
9.  Enforce identity and revision rules in the service/controller layer.
    Do not rely on the UI to enforce them.
10. Add backup/restore tests. New stores must be included by `dump()`
    and `restore()` through `STORES`.
11. Add migration tests from a real v3-shaped test database to v4.
    Verify every pre-existing store and row survives.
12. Add CRUD and validation tests, including answer references to
    missing options, duplicate option IDs, duplicate option text,
    invalid type, and invalid status.

### Required tests

-   v3→v4 migration creates both stores.
-   Existing v3 records remain unchanged.
-   `questions` index `byExam` returns only the selected exam's records.
-   `generations` index `byExam` returns only the selected exam's
    records.
-   CRUD operations work.
-   Invalid records are rejected before persistence.
-   Approved-question edits increment `rev`.
-   Existing generation records are detectable as stale after source
    content changes.
-   Backup export/restore includes both stores.
-   Legacy backup without either new store still restores.
-   All pre-existing suites remain green.

### Exit gate

Migration is additive, both stores are backed up, schema validation is
independently tested, and no existing database record or scoring
contract changes.

------------------------------------------------------------------------

## 4.3 E1.2 --- Digital question-source template and import pipeline

**Objective:** normalize CSV/XLSX source rows into pending canonical
question records with explicit mapping and validation.

### Files

-   Add: `src/services/question-template.js`
-   Add: `src/services/question-import.js`
-   Add: `tests/question-import-selftest.js`
-   Add: `src/views/exams/question-import-view.js`
-   Modify: `src/routes/index.js`
-   Modify: `src/i18n/en.js`
-   Modify: `src/app.css`

### Service-first sequence

1.  Inspect `answer-key-import.js` and `answer-key-template.js` in full.
2.  Reuse `exceljs` for XLSX parsing/writing. Do not install another
    spreadsheet dependency.
3.  Export `SUPPORTED_QUESTION_FORMATS = ['.csv', '.xlsx']` or a
    similarly explicit constant.
4.  Implement `detectQuestionFormat(filename)` returning `csv`, `xlsx`,
    or `null`. Match the existing answer-key extension behaviour unless
    a deliberate difference is documented.
5.  Implement `buildQuestionTemplateCsv()` and
    `buildQuestionTemplateXlsx()`.
6.  Include stable `itemId` and option identity columns in the template.
    Generate starter IDs as labels/identifiers, not content hashes.
    Document how copied rows must receive unique IDs.
7.  Use one column per option (`optionA` ... `optionE`) with the exact
    final header names documented in the Instructions worksheet. Keep
    the mapping flexible enough for a supported variable option count.
8.  Include fields for `type` (optional in the teacher template),
    `stem`, `answer`, `marks`, `section`, `subject`, `shuffle` policy
    override, `groupId`, and any type-specific numerical metadata
    supported in E1.
9.  Implement header normalization and aliases in the service, but show
    the detected mapping to the teacher before parsing is committed.
    Never silently accept an ambiguous mapping.
10. Implement a matrix extractor for CSV and XLSX. Preserve raw cell
    text; do not convert numeric identifiers through floating-point
    parsing. `0012` must remain `0012`.
11. For XLSX, explicitly define behaviour for multiple worksheets,
    hidden sheets, merged cells, blank rows, formula cells, boolean
    values, and worksheet selection. If unsupported, return a named
    issue instead of silently skipping content.
12. Infer question type only from safe evidence. Option count is primary
    evidence for MCQ candidates; boolean/T/F cells may indicate
    TRUE_FALSE. Show one file-level inference summary and ask for
    confirmation once per file.
13. Strip typed labels conservatively:
    -   option labels such as `A)`, `A.`, `(A)` only when they match the
        source column's implied label;
    -   stem numbering such as `Q4.` or `4.` only when it matches the
        row's sequential/question identity rule;
    -   show every stripped token in preview;
    -   ambiguous cases become warnings and are not silently stripped.
14. Assign stable IDs to rows without an ID on first import. Preserve
    the assigned ID when the imported workbook is re-imported/exported.
    Do not derive IDs from text hashes.
15. Create `optionId` values once and retain them. Correct answers must
    resolve to option IDs after normalization.
16. Detect shuffle-policy hazards and emit warnings:
    -   "All of the above" / "None of the above";
    -   answer options that reference letters;
    -   stems that reference other question numbers;
    -   shared passage/reference groups;
    -   TRUE_FALSE fixed order.
17. Validation errors block that row from approval:
    -   missing stem/type/required values;
    -   invalid type;
    -   duplicate option text within a question;
    -   blank option in a declared option range;
    -   answer references a missing option;
    -   malformed marks/numerical metadata;
    -   duplicate `itemId`.
18. Warnings remain reviewable but do not automatically reject the
    entire file:
    -   duplicate stems;
    -   figure/diagram references when source is text-only;
    -   detected pinned options/groups;
    -   ambiguous label stripping;
    -   inferred type pending teacher confirmation.
19. Return a preview object with a stable contract:

``` js
{
  ok: false,
  format: 'xlsx',
  mapping: { /* detected header -> canonical field */ },
  mappingCandidates: [],
  inference: { summary: '', requiresConfirmation: true },
  counts: { total: 0, valid: 0, errors: 0, warnings: 0, bySection: {}, byType: {} },
  questions: [],
  issues: [],
  strippedLabels: [],
  duplicateMatches: []
}
```

20. `counts` are per section and per type. Do not report counts per set
    at import time; sets do not exist until generation.
21. Duplicate re-import resolution is per item, with old-vs-new diffs.
    Do not use one blanket replace/keep/cancel decision for the entire
    file.
22. Do not persist during parsing or preview. The teacher must
    explicitly confirm after reviewing the preview.
23. When saving, persist imported rows as `pending` questions, not
    `approved`.
24. For exports that include free-text question content, protect against
    spreadsheet formula injection by prefixing cells beginning with `=`,
    `+`, `-`, or `@` using the approved safe-export rule.
25. Unsupported `.pdf`, `.docx`, image, and other inputs must return
    `unsupported-format` and list supported formats. Do not add OCR or
    cloud conversion.

### View sequence

1.  Add `/exams/import` to `ROUTES`.
2.  Implement `QuestionImportView extends View`.
3.  Require `this.ctx.query?.id`; if missing, navigate back to `/exams`.
4.  Load exam metadata using `this.app.getAllExams()` or a focused App
    method.
5.  Provide template download controls using the existing download
    helper.
6.  Provide file selection accepting only `.csv,.xlsx`.
7.  On file selection, read bytes/text in the view and pass them to
    `question-import.js`.
8.  Render mapping confirmation, type-inference confirmation, issue
    list, stripped-label report, duplicate diff, and
    per-section/per-type counts.
9.  Disable the final import button when blocking errors exist or
    required confirmations remain unanswered.
10. On explicit confirmation, call an App mutation such as
    `this.app.importQuestions(examId, questions)`.
11. Show success/failure using existing toast/message conventions.
12. Keep the view free of direct IndexedDB imports.

### Required tests

All source-proposal tests in Appendix D §5.2, including CSV/XLSX round
trips, unsupported formats, mapping confirmation, inference
confirmation, conservative stripping, duplicate diff, formula-injection
protection, RTL/non-Latin, CRLF/BOM, raw numeric identifiers, boolean
TRUE/FALSE, hidden/merged sheets, and error/warning classification.

### Exit gate

A supported digital file can be previewed, corrected, and explicitly
imported as pending records. No record is saved before confirmation; no
invalid row can be approved or generated.

------------------------------------------------------------------------

## 4.4 E1.3 --- Teacher question review

**Objective:** provide a review stage that preserves original imported
content and makes approval explicit.

### Files

-   Add: `src/views/exams/question-review-view.js`
-   Modify: `src/routes/index.js`
-   Modify: `src/app.js`
-   Modify: `src/i18n/en.js`
-   Modify: `src/app.css`
-   Add: `tests/question-review-selftest.js`

### Implementation sequence

1.  Add `/exams/review` as a lazy route.
2.  Load questions for the exam through an App method, for example
    `this.app.getQuestionsByExam(examId)`.
3.  Display pending questions with:
    -   source file and source row;
    -   retained `source.raw`;
    -   normalized stem and options;
    -   detected type and inference evidence;
    -   validation errors and warnings;
    -   stripped-label report;
    -   `shuffle` policy, `pinReason`, and `groupId`.
4.  Add per-question actions:
    -   **Accept** --- only when no blocking errors remain;
    -   **Reject** --- changes status to `rejected`, retaining source
        data;
    -   **Edit** --- changes normalized fields, retaining the original
        source record.
5.  On editing an approved question, increment `rev` and make dependent
    generation records stale by source-version comparison.
6.  Add **Accept all clean**. It must affect only rows with no blocking
    errors and must show the exact number of records to be accepted.
7.  Add issue-type filters and a live approved/total progress counter.
8.  Add reject undo that restores the prior pending record from the
    retained source/working copy. Do not erase rejected content.
9.  Block approval while any blocking error remains. Warnings may be
    accepted only after teacher review.
10. Render a print preview using the same question-paper renderer used
    by E1.5. Do not build a separate preview renderer that can drift
    from final output.
11. Ensure all dynamic text uses safe DOM text insertion.
12. Save through App methods; the view must not access IndexedDB.
13. Make all controls functional. A visually present but inert control
    is a release failure.

### Required tests

-   Pending/approved/rejected lifecycle.
-   Accept blocked when errors exist.
-   Warnings remain visible.
-   Edit preserves original source.
-   Approved edit increments `rev`.
-   Bulk accept touches only clean rows.
-   Reject undo restores pending data.
-   Filter and progress counter update correctly.
-   Print preview matches package renderer output for the same fixture.

### Exit gate

Every question entering generation is approved, valid, traceable to its
source, and reviewable by the teacher.

------------------------------------------------------------------------

## 4.5 E1.4 --- Deterministic generation engine

**Objective:** produce reproducible sets and canonical keys from an
immutable approved-question snapshot.

### Files

-   Add: `src/services/exam-generation.js`
-   Add: a focused canonical serialization/hash utility if not already
    present.
-   Add: `tests/exam-generation-selftest.js`
-   Modify: `src/db/evalbee-clone.js` for atomic persistence.
-   Modify: `src/app.js` for App-facing generation methods.
-   Add a generation comparison view or an additive section in the exam
    detail workflow.

### Implementation sequence

1.  Keep `exam-generation.js` free of DOM and IndexedDB. It accepts
    normalized, validated input and returns a dry-run result.
2.  Define a single exported `EXAM_GENERATION_ALGORITHM_VERSION`.
3.  Accept explicit inputs: approved questions, exam metadata, selected
    template, requested set count, master seed, shuffle/quality
    policies, and copy-plan inputs.
4.  Validate all questions before generating:
    -   `status === 'approved'`;
    -   unique `itemId`;
    -   valid question type;
    -   valid options and answers;
    -   valid marks and per-section totals;
    -   valid shuffle policy and group membership;
    -   no unsupported type/template combination.
5.  Canonically sort the source questions by `itemId` before any shuffle
    operation. Never rely on IndexedDB `getAll()` ordering.
6.  Build canonical source serialization and compute `sourceVersion`
    from its SHA-256 digest.
7.  Use the repository's `mulberry32` implementation/pattern from
    `audit-sample.js`, but do not reuse the audit-sampling stream state.
8.  Derive each set's seed from the master seed and set index using a
    documented, deterministic derivation function.
9.  Create separate named PRNG streams for:
    -   question-order shuffling;
    -   option-order shuffling. Changing option-shuffle rules must not
        change question order; adding a set must not perturb existing
        set streams.
10. Use Fisher--Yates only. Never use
    `array.sort(() => random() - 0.5)`.
11. Shuffle questions within sections by default; do not interleave
    sections.
12. Move passage/reference groups as a unit. Preserve within-group order
    unless a separately approved rule says otherwise.
13. Keep TRUE_FALSE option order fixed (`none`).
14. Keep semantically pinned options fixed (`pinned`), with the detected
    `pinReason` retained in the generation report.
15. For free options, shuffle by stable `optionId`, not by answer
    letter.
16. Store correct answers as `answerOptionIds`. After the option order
    for a set is finalized, derive the printed correct letter from the
    location of the correct `optionId`.
17. Implement exactly one shared `columnForPosition(position)` function.
    Use it to derive `answerSheetColumn` for canonical keys and all
    generated-sheet validation. Do not persist a second independently
    calculated column map.
18. Persist a `setMaps` structure that records printed question position
    → `itemId` and printed option position → `optionId`, plus any
    group/section metadata required to re-render.
19. Build canonical `sets` output for every generated set. The resulting
    question key entries must use the existing field names:

-   `id`
-   `type`
-   `answerSheetColumn`
-   `answer`

20. For each set, derive `answer` as the correct printed letter (or the
    existing canonical representation for non-choice types). Preserve
    `negative`, `negativeValue`, and `testId` conventions.
21. Validate the generated set against the printed question model---not
    just against stored answer letters. Confirm that each key's answer
    maps to the actual correct option text at the printed position.
22. Enforce cross-set invariants:

-   identical `itemId` multiset in every set;
-   same number of questions per section;
-   equal total marks across sets;
-   per-section marks equal across sets;
-   total marks equal to `exam.maxMarks`;
-   all generated key rows complete and unique;
-   columns valid, unique, and contiguous where required by the selected
    sheet.

23. Enforce the selected OMR template question cap and option-bubble
    limits at generation start. If the selected output is not OMR, do
    not impose OMR-only limits.
24. Implement quality guards:

-   minimum inter-set difference;
-   maximum same-letter correct-answer run;
-   answer-letter distribution skew bound.

25. Retry deterministically using `(masterSeed, setIndex, attempt)` and
    record the attempt count and every guard outcome. If the configured
    retry limit is exhausted, return a blocking generation error; do not
    silently relax guard thresholds.
26. Produce an in-memory dry-run result and a set-comparison screen. No
    persistence occurs before the teacher confirms.
27. Regeneration creates a new `generationId` and retains historical
    generation records.
28. Before replacing current keys, inspect existing results. If results
    exist against the key sets being replaced, warn and require explicit
    confirmation. Never silently overwrite keys used for scoring.
29. Freeze a `contentSnapshot` containing all approved question data
    needed for historical rendering.
30. Store `seed`, `algorithmVersion`, `sourceVersion`, `setSeeds`,
    `setMaps`, `contentSnapshot`, `templateChoice`, `copyPlan`,
    `attemptCount`, and `guardsReport`.
31. Mark a generation stale in the UI when current approved-question
    `sourceVersion` differs from the record's `sourceVersion`. Stale
    status is a warning; it does not prevent re-downloading from the
    frozen snapshot.
32. Refuse an unknown `algorithmVersion`. Never reinterpret an old
    generation with a new algorithm.
33. On confirmation, call one App method that delegates to one atomic
    `EvalBeeClone` transaction covering `keySets` and `generations`. Do
    not use repeated `createAnswerKey()` calls or
    `updateAnswerKeysForExam()` for this operation.
34. The atomic persistence method must prepare records before opening
    the transaction, queue all writes synchronously, and allow a
    transaction abort to roll back every key and the generation record.
35. Keep the existing `keySets` record shape. Add generation linkage
    only as an additive field if required and explicitly documented; do
    not break `keySelection` readers.

### Required tests

In addition to every test in Appendix D §5.4 and §5.9:

-   same seed and same source version produce identical canonical
    output;
-   different seeds produce different order when shuffling is allowed;
-   question stream and option stream are independent;
-   deterministic golden fixture hash;
-   property-style sweep over seeds, question counts, option counts, and
    question-type mixes;
-   degenerate one-question case;
-   two-option case;
-   all-pinned case;
-   no-shuffle TRUE_FALSE case;
-   grouped passage/reference block case;
-   section boundaries preserved;
-   stable option identity and answer correctness;
-   printed option text and key mapping match;
-   `columnForPosition()` is the only column derivation path;
-   all cross-set invariants;
-   quality guards and deterministic retries;
-   pending/rejected/invalid question rejection;
-   stale generation detection after approved edit;
-   unknown algorithm version refusal;
-   transaction abort leaves no partial keys or generation record;
-   regeneration history retained;
-   scored-result replacement warning/confirmation path.

### Exit gate

A dry-run produces at least two valid reproducible sets; every printed
question and its canonical key match; the frozen generation record is
sufficient for historical re-rendering; atomic persistence succeeds or
fails as one unit.

------------------------------------------------------------------------

## 4.6 E1.5 --- Examination package builder

**Objective:** package the generated exam, student papers, OMR sheets,
teacher keys, manifest, and reproducibility record.

### Files

-   Add: `src/services/exam-package.js`
-   Modify: `src/views/exams/exam-detail-view.js`
-   Modify: `src/app.js` only if package data access needs a controller
    method.
-   Modify: `src/services/sheet-pdf.js` only for backward-compatible
    deterministic metadata support.
-   Add: `tests/exam-package-selftest.js`

### Package contract

The ZIP contains:

``` text
README.txt
student/
  Set-A-question-paper.html
  Set-A-omr-sheet.pdf
  Set-B-question-paper.html
  Set-B-omr-sheet.pdf
teacher-only/
  Set-A-answer-key.csv
  Set-A-answer-key-with-options.csv
  Set-B-answer-key.csv
  Set-B-answer-key-with-options.csv
  manifest.json
  generation-record.json
  handout-order.csv
```

The exact filename convention must be deterministic, safe for file
systems, and documented in the manifest.

### Implementation sequence

1.  Accept a persisted `generationId`; do not generate a fresh shuffle
    in the package builder.
2.  Load the frozen generation record and validate its
    `algorithmVersion`.
3.  Render every per-set question paper from `contentSnapshot` and
    `setMaps`.
4.  Use HTML plus print CSS for question papers. Add `dir="auto"` to
    question/stem/option text containers so mixed-direction and RTL text
    renders correctly.
5.  Escape all imported question text. Never concatenate untrusted
    source text into raw HTML without a tested escaping function.
6.  Student-facing files contain only an opaque set label such as
    `Set A`. They must not contain:
    -   master seed;
    -   per-set seed;
    -   `sourceVersion`;
    -   algorithm internals;
    -   answer keys;
    -   teacher-only comments;
    -   generation debug data.
7.  Render the matching OMR sheet using the existing
    `sheet-templates.js` facade and the existing `sheet-pdf.js`
    pipeline. Do not recreate geometry or QR payloads in the package
    service.
8.  Confirm template selection and question count before rendering.
    Respect existing template limits.
9.  Produce teacher-only answer-key CSVs using `serializeAnswerKeyCsv()`
    from `answer-key-csv.js`.
10. Produce a teacher-only human-audit key that includes printed letters
    and corresponding option text.
11. Produce `manifest.json` with:
    -   exam/generation identifiers;
    -   `algorithmVersion`;
    -   `sourceVersion`;
    -   seed and set seed metadata;
    -   set labels;
    -   template IDs and template family;
    -   copy counts;
    -   handout order;
    -   file names and per-file checksums;
    -   creation/generation metadata.
12. Keep seed and reproducibility metadata exclusively under
    `teacher-only/`.
13. Implement copy distribution using quotient/remainder allocation.
    Example: 31 students across 3 sets → 11/10/10. State the
    tie/remainder rule in the manifest.
14. Keep spares separate from the entered student count. They must not
    inflate the student distribution total.
15. Generate a deterministic interleaved handout order (A, B, C, A, B, C
    ...) using the actual set allocation. Verify the order contains each
    student copy exactly once.
16. Use `fflate`, already installed, for ZIP creation. Do not add a ZIP
    dependency.
17. Sort ZIP entries before assembly; use a constant ZIP entry timestamp
    and fixed compression settings.
18. Pin jsPDF creation date and document ID through a
    backward-compatible option in `canvasToSheetPdf()` if the installed
    jsPDF API supports it. Keep default behaviour unchanged for existing
    callers.
19. Re-download must use the stored snapshot and set maps, not current
    question rows and not a new shuffle.
20. Add per-file SHA-256 assertions. If raw ZIP bytes are not stable
    across supported browsers/runtime versions, document the boundary
    and assert deterministic file contents/checksums rather than
    claiming byte identity without proof.
21. Ensure ZIP contents exactly equal the manifest file list. No phantom
    files and no missing manifest entries.
22. Use the existing `downloadBlob()` helper for download.

### Required tests

-   ZIP file list equals manifest file list.
-   Every generated set has one question paper and one matching OMR
    sheet.
-   All teacher-only files are in `teacher-only/`.
-   No seed or generation metadata occurs under `student/`.
-   Question paper contains every question exactly once and in printed
    order.
-   Question paper option text matches the key.
-   RTL/non-Latin content survives.
-   HTML content is safely escaped.
-   OMR sheet template and QR metadata remain compatible with existing
    scan path.
-   Copy arithmetic including 31/3 → 11/10/10.
-   Spares remain separate.
-   Handout order includes each allocated copy once.
-   Re-download from frozen snapshot yields matching file hashes.
-   Stale generations re-download from their snapshot with a visible
    stale warning.
-   Unknown algorithm version is refused.
-   Template caps are enforced.
-   ZIP metadata is deterministic to the level claimed.

### Exit gate

A teacher can download a complete package; the manifest accurately
describes every file; students receive no seed/key material; historical
re-download does not reshuffle; existing sheet and scan contracts remain
intact.

------------------------------------------------------------------------

## 4.7 E1.6 --- Generation-to-OMR bridge validation

**Objective:** prove the generated set maps correctly through the real
OMR rendering, decoding, and scoring pipeline.

### Files

-   Extend `scripts/validate-adm-templates.mjs` or add
    `scripts/validate-generation.mjs`.
-   Add/extend `tests/generation-omr-bridge-selftest.js`.
-   Reuse the existing `tests/fixture-factory/` infrastructure.

### Implementation sequence

1.  Create a fixed question-bank fixture with at least two sections and
    multiple question types.
2.  Generate at least two sets with a fixed master seed.
3.  Render the actual sheet templates selected by the generation record.
4.  Use the fixture factory to paint marks corresponding to the
    generated per-set keys.
5.  Decode through the actual scan path, not a test-only decoder.
6.  Score through the existing `scoreResult` pipeline.
7.  Assert expected marks and per-question outcomes.
8.  Assert correct option **text** at every printed position, not merely
    the printed letter.
9.  Add a mutation test that deliberately corrupts `columnForPosition()`
    mapping in an isolated test copy and proves the bridge test fails.
10. Add a second mutation that deliberately changes an option order and
    proves the bridge test fails.
11. Keep synthetic-test seeds independent from exam-generation seeds.
12. Keep the physical corpus evidence boundary visible. Synthetic
    success does not prove physical print/photo reliability.

### Exit gate

The generated set → sheet → painted fixture → decoder → score round-trip
passes for each tested template, and the mutation tests demonstrate that
the safety net detects deliberately broken mappings.

------------------------------------------------------------------------

## 4.8 E1.7 --- Browser smoke and limitations report

**Objective:** verify the teacher's end-to-end journey and publish
honest supported/unsupported boundaries.

### Files

-   Add: `docs/limitations.md`
-   Extend the existing browser smoke harness or add a focused
    exam-generation smoke test.
-   Add the test runner registration if needed.

### Browser path

1.  Open an existing exam.
2.  Import a CSV question source.
3.  Confirm the column mapping.
4.  Review type inference.
5.  Confirm import.
6.  Review pending questions.
7.  Edit one question and accept it.
8.  Reject another and undo rejection.
9.  Bulk-accept clean questions.
10. Generate two sets.
11. Inspect the set-comparison view.
12. Confirm generation.
13. Download the package.
14. Inspect student and teacher-only package paths.
15. Re-download the same generation and compare hashes.
16. Open Quick Scan and confirm generated canonical keys are available.
17. Run a regression path proving an existing hand-entered key still
    works.

### Limitations report must state

-   CSV/XLSX are supported for question-source import.
-   PDF/DOCX/OCR/image question extraction are unsupported in this
    tranche.
-   Diagram/image references are warnings; the source is text-only
    unless a later feature explicitly adds media.
-   Synthetic OMR bridge tests are not physical-sheet proof.
-   Physical validation is governed by P2.10 `npm run corpus-gate`.
-   Any unsupported type, template limit, or scoring limitation is named
    explicitly.
-   No cloud AI, telemetry, account, or server processing is introduced.

### Exit gate

Browser smoke is recorded with actual output; limitations are explicit
and do not overstate verification.

------------------------------------------------------------------------

## 4.9 E2 refinements --- existing answer-key workflow

These items are separate from the new question-source importer. Do not
confuse the question-import type inference in E1.2 with
answer-key-import type inference in E2.1.

### E2.1 --- Answer-key type inference

Files: `src/services/answer-key-import.js`,
`src/views/quick-scan-view.js`, `src/i18n/en.js`,
`tests/answer-key-import-selftest.js`, and the relevant Quick Scan
workflow suite.

1.  Keep `ANSWER_KEY_COLUMNS` and explicit-type imports fully backward
    compatible.
2.  Permit an absent `type` header only when the import preview can
    safely infer the type.
3.  Infer candidate types only from explicit safe evidence:
    -   A--D answer → MCQ_4 candidate, not silent final classification;
    -   T/F/true/false → TRUE_FALSE;
    -   numeric → NUMERICAL candidate.
4.  Show one file-level inference summary and require confirmation once
    per file.
5.  Highlight inferred cells and ambiguous rows.
6.  Never silently infer blank, ambiguous, or unsupported answers.
7.  Keep the existing canonical explicit-type CSV regression cases
    unchanged.

### E2.2 --- Example workbook (blocked on D-05)

1.  Do not implement until the owner records D-05.
2.  Use a separate Example workbook download.
3.  Include at least ten illustrative rows.
4.  Include an `EXAMPLE` column set to `TRUE`.
5.  Include an `EXAMPLE-` ID prefix.
6.  Refuse import if either signal remains.
7.  Report the affected rows clearly.
8.  Require a conscious teacher action to remove/override the example
    signal; do not silently accept examples into live data.
9.  Add tests for either signal independently, both signals together,
    and deletion of one signal.

### E2.3 --- Answer-key preview detail

1.  Keep current preview-before-save and validation gating.
2.  Add a collapsible per-set answer table in `quick-scan-view.js`.
3.  Display question ID, internal type, answer, and `answerSheetColumn`.
4.  Use the preview's canonical `sets` data; do not parse the file a
    second time in the view.
5.  Add UI tests for collapsed/expanded state and correct per-set rows.

------------------------------------------------------------------------

## 4.10 E4 tagging --- gated by D-04

Do not add persistent tag fields before D-04 is decided.

After approval:

1.  Add controlled vocabularies to the question schema using an additive
    migration.
2.  Add the approved required and optional tag fields.
3.  Keep teacher-maintained vocabulary values as the authority.
4.  Record tag provenance (`teacher` or `ai-suggested`) and reviewed
    state.
5.  AI suggestions may only choose values from the teacher's
    vocabularies.
6.  Unknown suggestions remain unaccepted until teacher review.
7.  Use the existing copy-paste `buildAiPrompt` pattern; do not add
    in-app cloud calls.
8.  Attach tags to stable `itemId`, not set positions.
9.  Use `setMaps` to associate an item across generated sets.
10. Add a scoring-independence test: identical scan reads must score
    identically whether tags are present, absent, or changed.

------------------------------------------------------------------------

## 4.11 E5 analytics --- gated by D-10 and E4 for tag analytics

1.  Re-read `src/services/item-analytics.js` and its current tests
    before modification.
2.  Preserve current `computeItemStats()` behaviour unless a separately
    reviewed change is approved.
3.  Add distractor counts from retained per-option reads.
4.  Separate omissions from wrong responses.
5.  Add the owner-approved minimum-N guard.
6.  Below the minimum, return an explicit `insufficient-evidence` state;
    never produce NaN or a diagnosis.
7.  Every percentage/fraction includes numerator and denominator in the
    returned object.
8.  Add report data-quality sections: counts, key version, voided items,
    coverage, and missing-data indicators.
9.  Label evidence tiers as observation, rule-based pattern, or
    hypothesis.
10. Do not present hypotheses as causes.
11. Add tag/unit subscores and planned-vs-assessed blueprint coverage
    only after E4.1 exists.
12. Include sample counts and uncertainty indicators in every tag/unit
    subscore.
13. Keep IRT, learning-style labels, teacher ranking/scoring, causal
    blame, and unsupported cross-exam trends out of scope.

------------------------------------------------------------------------

# 5. Work-item completion gates and local execution discipline

## 5.1 Standard start-of-step checklist

Before each E-item:

-   [ ] Confirm repository root and branch.
-   [ ] Confirm clean/understood working tree.
-   [ ] Confirm HEAD and compare with the baseline/last approved
    implementation commit.
-   [ ] Read every existing source file named by the work item.
-   [ ] Search for an existing implementation before adding a new file
    or symbol.
-   [ ] Confirm current migration version and route registry.
-   [ ] Confirm current tests and test-runner registration pattern.
-   [ ] Identify the smallest coherent implementation boundary.
-   [ ] Identify the acceptance criteria and regression red-lines.

## 5.2 Standard end-of-step checklist

-   [ ] New logic has direct unit/self-tests.
-   [ ] Persistence has migration/CRUD/backup tests where applicable.
-   [ ] UI has functional interaction tests and, where required, browser
    smoke.
-   [ ] Existing test suite count has not been reduced.
-   [ ] `npm test` run and actual output recorded.
-   [ ] `npm run check` run and actual output recorded.
-   [ ] `npm run lint` run and actual output recorded.
-   [ ] `npm run build` run and actual output recorded.
-   [ ] Additional work-item-specific commands run and reported.
-   [ ] `PROGRESS.md` board/snapshot/checklist updated.
-   [ ] Session log and `Work_Log.md` updated.
-   [ ] No unrelated files changed.
-   [ ] No commit/push performed.
-   [ ] AI Feedback Summary is concise and contains status, changed
    paths, test counts, errors, decision IDs, and next work item.

## 5.3 Stop conditions

Stop and report rather than improvising if:

-   local HEAD is newer and changes any named integration seam;
-   a database migration version is already beyond the planned version;
-   an expected method/export is absent or has a different signature;
-   the canonical `keySets` shape differs;
-   the selected sheet template cannot represent the question
    types/options;
-   marks do not reconcile to `exam.maxMarks`;
-   a generation transaction cannot be made atomic;
-   the import source is ambiguous or malformed beyond the documented
    recovery rules;
-   a test requires changing a red-line module;
-   a decision-gated feature is requested before its decision exists;
-   a test failure cannot be attributed confidently to the new change.

Do not "fix" a baseline failure as part of an unrelated work item.
Record it separately and ask the owner whether to isolate it.

## 5.4 Definition of done for the whole module

The module is not complete until:

1.  G0 governance adoption is approved.
2.  E1.1--E1.7 acceptance gates pass.
3.  E2.1 and E2.3 are complete or explicitly deferred by owner decision.
4.  E2.2 is either complete after D-05 or clearly deferred.
5.  E4 and E5 remain gated until their decisions are recorded.
6.  Existing OMR, scoring, scan, Quick Scan, results, and reporting
    regression tests remain green.
7.  Browser smoke has been executed and recorded.
8.  `docs/limitations.md` accurately describes supported and unsupported
    behaviour.
9.  P2.10 physical corpus status remains accurately represented;
    synthetic validation must not be described as physical validation.
10. The owner reviews the complete diff and authorizes any commit/push
    separately.

------------------------------------------------------------------------

# 6. Recommended session-sized delivery order

The estimates below are planning estimates, not guarantees. A local
implementation AI should stop at each work-item boundary even if it has
remaining context.

  -------------------------------------------------------------------------
  Sequence        Work item       Suggested scope        Must not be
                                                         bundled with
  --------------- --------------- ---------------------- ------------------
  1               G0              Governance adoption,   Any
                                  board reconciliation,  application-code
                                  baseline smoke         feature

  2               E1.1            Migration v4, schema   Import UI
                                  validator, persistence 
                                  and backup tests       

  3               E1.2-A          Question template      UI
                                  CSV/XLSX and pure      
                                  format/header          
                                  extraction             

  4               E1.2-B          Normalization,         Persistence UI
                                  inference, stripping,  
                                  policy detection,      
                                  validation matrix      

  5               E1.2-C          Import view, route,    Review UI
                                  App persistence        
                                  wrapper,               
                                  preview/confirmation   

  6               E1.3            Question review UI and Generation
                                  lifecycle actions      

  7               E1.4-A          Pure deterministic     IndexedDB
                                  PRNG, seed derivation, persistence
                                  ordering and option    
                                  identity               

  8               E1.4-B          Source hash, frozen    Package builder
                                  generation record,     
                                  guards, invariants,    
                                  tests                  

  9               E1.4-C          Set comparison UI and  E1.5
                                  atomic                 
                                  keySets+generations    
                                  persistence            

  10              E1.5-A          Question-paper         ZIP assembly
                                  renderer and           
                                  deterministic HTML     
                                  output                 

  11              E1.5-B          Sheet PDF integration, Browser smoke
                                  keys, manifest, copy   
                                  plan                   

  12              E1.5-C          ZIP assembly,          E1.6
                                  deterministic          
                                  re-download, package   
                                  tests                  

  13              E1.6            Synthetic              E1.7
                                  generation-to-OMR      
                                  bridge and mutation    
                                  checks                 

  14              E1.7            Browser smoke and      Optional E4/E5
                                  limitations report     work

  15              E2.1 + E2.3     Answer-key importer    E1 refactors
                                  inference and preview  
                                  detail                 

  16              E2.2            Example workbook only  Any speculative
                                  after D-05             implementation
                                                         before decision

  17              E4              Tagging only after     E1 core delivery
                                  D-04                   

  18              E5              Analytics guardrails   E1 core delivery
                                  only after D-10; tag   
                                  analytics after E4.1   
  -------------------------------------------------------------------------

The original proposal's effort estimates and parallel owner task are
preserved in Appendix D §12.

------------------------------------------------------------------------

# 7. Decisions that remain with the owner

The implementation AI must not silently settle these:

  -----------------------------------------------------------------------
  Decision              Required owner action       Work blocked
  --------------------- --------------------------- ---------------------
  D-01                  Approve two-track release   E1 start
                        scope: physical OMR v1.0    
                        gate plus exam-production   
                        module as a separate        
                        deliverable                 

  D-04                  Approve the question-tag    E4
                        taxonomy and controlled     
                        vocabularies                

  D-05                  Approve Example workbook    E2.2
                        behaviour and import        
                        refusal rules               

  D-06                  Decide                      Any scoring behaviour
                        fill-in-the-blank/numeric   change
                        tolerance only if required  

  D-09 residual         Decide whether teacher-only Final E1.5 package
                        manifest is printed or      review
                        remains digital             

  D-10                  Approve minimum sample      E5.1
                        size/evidence thresholds    

  D-070                 Approve roadmap adoption,   Governance adoption
                        two-track scope, and phase  
                        namespace convention        

  D-071                 Approve canonical question  E1.1/E1.4
                        schema and frozen           
                        generation record           
  -----------------------------------------------------------------------

Recommendations in the source proposal remain recommendations until the
owner records a decision.

------------------------------------------------------------------------

# 8. Risks and protections

In addition to the full source risk register in Appendix D §14:

1.  **Schema drift:** local code may have advanced. Always inspect
    before implementing; never downgrade a DB.
2.  **Key-model divergence:** generated keys must pass through the same
    canonical `sets` structure as manual/imported keys.
3.  **Partial persistence:** keys and generation record must be
    committed atomically.
4.  **Unstable randomness:** sort all input collections before seeded
    shuffling; isolate per-set and per-purpose streams.
5.  **Option transposition:** stable `optionId` identity is the only
    source of truth; printed letters are derived.
6.  **Historical re-render drift:** store snapshot, maps, template
    choice, and algorithm version; do not regenerate from current rows.
7.  **Seed leakage:** seed and reproducibility data must not appear in
    student-facing files.
8.  **HTML injection:** question content is untrusted input; escape it
    and render with safe DOM/HTML rules.
9.  **Spreadsheet formula injection:** sanitize exported free-text
    cells.
10. **RTL/non-Latin loss:** preserve Unicode, use `dir="auto"`, and test
    representative right-to-left and non-Latin fixtures.
11. **Template mismatch:** validate question/option limits before
    generation and again before package assembly.
12. **False confidence from synthetic tests:** keep the physical corpus
    gate distinct and accurately labelled.
13. **Governance drift:** `PROGRESS.md` remains the single status
    source; `DECISIONS.md` remains append-only.
14. **Scope creep:** no cloud AI, accounts, telemetry, OCR, PDF/DOCX
    extraction, IRT, or other gated work without an explicit owner
    decision.

------------------------------------------------------------------------

# 9. Final implementation hand-off

The next implementation session must begin with **G0 only**. It must not
start E1.1 until the owner has reviewed and accepted the governance
adoption result.

After G0, the local implementation AI should be given exactly one
work-item instruction at a time, for example:

> Implement only E1.1 from the approved Zedu × Exam Platform Master
> Integration Implementation Plan. First inspect the local repository
> and verify every named file/API against the plan. If any integration
> seam differs, stop and report it. Do not implement E1.2 or any UI. Do
> not commit or push. Add the required tests, run the relevant checks,
> update the repository's progress/session records, and return the
> required work-item report.

The same pattern applies to each later work item. The owner reviews the
report and authorizes the next step.

------------------------------------------------------------------------

# Appendix D --- Complete original proposal, full content retained

The following appendix is the full supplied Rev 2 plan. It is retained
in full to preserve every original requirement, explanation, decision,
estimate, table, risk, evidence reference, and owner-review traceability
point.

------------------------------------------------------------------------

# Zedu × Exam Platform Master Project Plan v3 --- Integration Implementation Plan

**Prepared:** 9 December 2026 · **Revision:** Rev 2 --- incorporates the
owner's second review round in full (stable option identity,
per-question shuffle policy, frozen generation inputs, byte-stable
re-download, package contents incl. per-set question papers,
import/review hardening, extra tests, and the three internal
inconsistencies). Every review point is traceable in Appendix C.
**Repository verified:** `onlinezubair2/zedu`, branch `main`, commit
`3523dcc45f13913ebafd65314864dfdd69815bb8` (2026-12-09; still HEAD at
Rev 2), read-only verification **Status:** Proposed owner-review draft
--- companion to
`Exam_Platform_Master_Project_Plan_v3_Implementation_Roadmap.md`
(hereafter "the v3 roadmap") **Purpose of this document:** make the v3
roadmap land on the *actual* repository --- seamlessly, without
rebuilding what already exists and without regressing the 45 green test
suites --- by reconciling every v3 requirement against verified
repository state and turning the genuine gaps into concrete, file-level
work items that follow the repository's own governance protocol
(`PROGRESS.md`, `DECISIONS.md`, `Work_Log.md`, session discipline).

------------------------------------------------------------------------

# 0. How to use this document, precedence, and terminology

## 0.1 Consumers

1.  **The owner** --- reads Sections 1, 11, 12 and 13: what is already
    done, which decisions remain, what to do next.
2.  **The implementation AI** --- reads Sections 3--10 and 14 before
    touching code: what exists (do not rebuild), what is missing (build
    this), which seams to plug into, which regression red-lines are
    inviolable.

## 0.2 Precedence rules (v3 §2 applied to this repository)

The v3 roadmap already defines precedence: (1) explicit latest owner
instruction; (2) **verified current repository behaviour and automated
tests**; (3) approved v3 decisions; (4) the v2 plan; (5) earlier
unapproved proposals. This document applies rule (2) seriously: where
the v3 roadmap's *assumptions* about the repository conflict with
*verified repository state*, repository state wins and the conflict is
recorded (see D-02 in Section 11 --- the most important case). Nothing
in this plan asks anyone to trust a commit message, a session log, or
this document itself without a verification command behind it (v3 §2's
verification-over-summaries rule, adopted as-is).

## 0.3 Terminology namespace (collision warning)

Two phase numbering systems exist and they do **not** align. This
document is strict about the distinction, and the implementation AI must
be too:

  ---------------------------------------------------------------------
  Prefix                             Meaning
  ---------------------------------- ----------------------------------
  **v3-Phase N**                     A phase of the v3 roadmap
                                     (baseline / exam generation /
                                     answer-key workflow / OMR test kit
                                     / tagging / analytics / optional)

  **programme Phase N (P N.x)**      The repository's own plan files
                                     (`01`--`13`), work items
                                     P0.1--P5.6
  ---------------------------------------------------------------------

The dangerous collision: v3-Phase 2 (answer keys) vs programme Phase 2
(sheet recognition). Never write "Phase 2" unqualified again, in any
document, commit message, or session log.

## 0.4 What this document is not

It is not a re-write of the v3 roadmap (keep v3 as the control layer),
not a re-write of the v2 blueprint (keep v2 as the source archive), and
not a new source of truth for status --- `PROGRESS.md` remains the
repository's single source of truth (v3 §7 explicitly requires using the
existing mechanism rather than creating a competing one). This plan
*feeds* those mechanisms.

------------------------------------------------------------------------

# 1. Executive summary

**Verdict:** the repository is dramatically ahead of the v3 roadmap's
baseline assumptions on everything downstream of answer keys, and
completely missing the roadmap's centrepiece. Concretely, at commit
`3523dcc`:

-   **v3-Phase 0 (baseline)** --- met. The repository has its own
    baseline discipline and a richer one (45 self-test suites green, 90
    modules resolve, lint clean, build green, ADM templates validated
    end-to-end; Section 2).
-   **v3-Phase 1 (core exam generation: digital source → normalized
    questions → teacher review → deterministic multi-set generation →
    validated keys → downloadable package)** --- **≈ 0% present.** No
    question content exists anywhere in the data model (exams are
    metadata + answer keys; there is no question bank, no digital-source
    import, no shuffling, no seed/reproducibility, no package assembly).
    A `shuffle` symbol search across `src/` returns zero hits. This is
    the build.
-   **v3-Phase 2 (answer-key template / import / preview / edit /
    select)** --- **≈ 90% done**, landed in commit `3523dcc` itself
    (2026-12-09): canonical CSV/XLSX template with Instructions sheet,
    multi-format import converging on the single canonical `sets` model,
    preview with errors/warnings gating save, explicit confirmation,
    duplicate replace/keep/cancel, editable grid that preserves unsaved
    edits, saved-key library feeding Quick Scan. Remaining gaps are
    small (Section 6): no type-inference (the teacher-facing `type`
    column is still required), no example workbook (D-05), preview shows
    counts rather than per-set answers.
-   **v3-Phase 3 (OMR synthetic test kit)** --- **done in
    developer-tooling form** and *stronger than the v3 roadmap assumed*:
    the repository does not merely generate synthetic sheets and ground
    truth --- it renders sheets, prints A4 PDFs, detects its own ArUco
    markers, decodes its own QR, reads painted fills through the real
    scan path, and scores them (`npm run validate-adm` passes on all
    four ADM templates including render→scan→score round-trips; a
    15-sheet synthetic "real test" graded 15/15). The single honest open
    item is the physical print→photo corpus gate (P2.10), which is an
    **owner** action, already prepared as a kit (`tests/corpus/`).
-   **v3-Phase 4 (tagging)** --- absent, correctly gated on taxonomy
    decision D-04.
-   **v3-Phase 5 (analytics)** --- partial: item difficulty,
    point-biserial discrimination and three flag classes exist
    (`item-analytics.js`); the v3 guardrails (distractor counts,
    omit-vs-wrong split, minimum-N "insufficient evidence",
    numerator/denominator on every percentage, data-quality sections) do
    not.
-   **v3-Phase 6 (optional)** --- maps cleanly onto the repository's
    existing deferred-trigger register; nothing to do now.

**Therefore the integration is:** (a) a small governance merge so the v3
roadmap lives inside the repository's existing single-source-of-truth
mechanisms (Section 4); (b) one genuine build --- the v3-Phase 1
vertical slice, delivered as seven work items with file-level seams
(Section 5); (c) three small v3-Phase 2 refinements (Section 6); (d) one
owner physical task (P2.10) that runs in parallel because it needs the
owner's hands, not the AI's; (e) tagging and analytics extensions behind
two owner decisions (D-04, D-10). Estimated effort: **≈ 7--8
implementation-AI sessions** for the first tranche (governance +
v3-Phase 1 + v3-Phase 2 refinements --- Rev 2 hardening adds ≈ 1), plus
2--3 more after the tag taxonomy is approved.

**Rev 2 (owner review) hardening, now baked into the work items below:**
option identity is structural --- stable `optionId`s with per-set
printed letters *derived* (the "transposed blindly" bug class is removed
by construction, not by testing); shuffling honours a per-question
policy (pinned "all of the above"-class options, fixed TRUE/FALSE order,
passage/reference groups, within-section scope) driven by independent
per-set seed streams and Fisher--Yates only; generation inputs are
frozen (content snapshot + `sourceVersion` hash + revision counters,
unknown `algorithmVersion` refused, golden-file test); the package gains
the missing **per-set question paper** and a `student/` vs
`teacher-only/` split that keeps the seed out of student hands (settling
D-09 by construction); re-download byte-stability is engineered (pinned
jsPDF date/ID, constant zip mtimes/level, hash assertions as fallback)
rather than assumed; and import/review gained mapping confirmation,
typed-label stripping, the full error/warning matrix, per-item duplicate
diffs and bulk-review affordances. Appendix C maps every review point to
its landing place.

**The seamlessness rule that makes this safe:** the new exam-generation
code *outputs into* the existing canonical answer-key model (the `sets`
structure from `answer-key-csv.js` persisted as `keySets`). Scoring
(`scoreResult`), key selection (`selectKeyForSheet` /
`createBatchKeyContext`), the scan decoder, the ADM reader, Quick Scan,
results and reports are **consumed, never modified**. Generation becomes
just another (deterministic) producer of the same keys a teacher could
have typed by hand. Section 14 lists the red-lines as explicit
prohibitions.

------------------------------------------------------------------------

# 2. Verified repository baseline (v3-Phase 0 result)

## 2.1 Repository identity and recent history

  ----------------------------------------------------------------------------------------------------------
  Field                Value
  -------------------- -------------------------------------------------------------------------------------
  Repository           `github.com/onlinezubair2/zedu`

  Branch               `main`

  HEAD at verification `3523dcc45f13913ebafd65314864dfdd69815bb8` ---
                       `feat(quick-scan): answer-key template, CSV/XLSX import, preview and editable grid`
                       (2026-12-09)

  Baseline commit of   `c566648dd147ebcf28751094c6f8b230d3d60e3e` (2026-12-06)
  the v3 discussions   

  Commits since the    `e6291701` (topnav responsive wrap + exam-detail back-link regression test),
  second external      `3ed3dc21` (fixture/lint/progress cleanup), `3523dcc` (v3-Phase 2 answer-key
  audit                workflow, +2,153/−37 lines)

  Working tree         Not verifiable read-only via API; `PROGRESS.md` Session 44 records a clean gate
                       (Section 2.2)
  ----------------------------------------------------------------------------------------------------------

## 2.2 Gate status (as recorded in `PROGRESS.md` Sections 1/6, Sessions 43--44, 2026-12-09)

  ---------------------------------------------------------------------
  Check                              Status
  ---------------------------------- ----------------------------------
  `npm test` (self-test suites)      **45 suites, 0 failures** (1,836
                                     assertions at Session 43 + four
                                     new suites in Session 44)

  `npm run check` (import graph)     90 modules, 0 unresolved, 0 bare
                                     imports, 6 runtime deps unused\*

  `npm run lint`                     0 errors, 0 warnings

  `npm run build`                    green

  `npm run validate-adm`             PASS on all 4 ADM templates
                                     (geometry, PDF, QR, markers, map,
                                     scanner render round-trip, scoring
                                     round-trip, SET-number round-trip)

  `npm run check-sheet-print`        120/120 checks green

  `npm run check-licenses`           661 components within the allowed
                                     set

  Real-world synthetic workflow      S200: 15/15 sheets PASS, scores
                                     200→165/200 match expected

  Physical print→photo corpus        **not run** --- owner-deferred
  (P2.10)                            (needs physical sheets)
  ---------------------------------------------------------------------

\* Session 44 records "6 runtime deps unused" in the `check` output ---
worth re-reading before the next session; it is a check-output note, not
a failure.

## 2.3 What the three new commits actually delivered (verified in code, not from messages)

-   `e6291701`: responsive `.topnav` wrap media query and the
    exam-detail back-link regression test --- the external audit
    findings **C-03 and N-01 are fixed** (verified:
    `exam-detail-view.js` now calls `this.backLink('/exams')`).
-   `3ed3dc21`: two-up registration fixture seam fixed, lint warnings
    resolved, board/validation tables updated.
-   `3523dcc` (the v3-Phase 2 delivery):
    `src/services/answer-key-template.js` (canonical blank CSV/XLSX
    template + Instructions sheet, blank starter rows),
    `src/services/answer-key-import.js` (format detection, CSV/XLSX
    extraction, canonical normalization, classified issues, AI prompt),
    `src/services/download.js` (deferred-revoke download helper --- this
    also **fixes external-audit finding C-16**),
    `src/components/answer-key-editor.js` (editable grid whose
    set-switching preserves unsaved edits --- **fixes C-05**), the
    rewritten Quick Scan answer-key card (template download, import with
    preview and save-gating, duplicate replace/keep/cancel, library,
    editor), plus four new test suites.

Also verified: `src/services/delivery-html.js` **exists and exports
`buildResultHTMLCard` and `toCardResult`** (the offline per-student HTML
result card, programme item P4.3, marked done 2026-12-07). An earlier
external-audit round had reported this symbol as absent; that report's
search was against a stale index --- the capability is real and tested,
and the earlier finding is withdrawn here.

Rev 2 verification additions: `sheet-pdf.js` builds jsPDF **without** a
pinned creation date or document ID (`setProperties({title})` only), and
`results.js`'s `validateResult` requires `setId` but **no** key-version
field --- both facts ground the E1.5 byte-stability work item and the
E1.4 regeneration guard below.

## 2.4 Governance inventory (verified)

  ---------------------------------------------------------------------
  Mechanism                          State
  ---------------------------------- ----------------------------------
  `PROGRESS.md`                      Single source of truth with a
                                     binding update protocol (Sections
                                     1--7), status snapshot dated
                                     2026-12-09, work-item board
                                     P0.1--P5.6, acceptance checklists,
                                     sprint/milestone tracker,
                                     validation table, append-only
                                     session log (44 sessions)

  `DECISIONS.md`                     Append-only, records D-001 ...
                                     D-067 and D-069

  `Work_Log.md`                      Engineering log, one entry per
                                     session

  Plan files                         `01-programme-overview.md` ...
                                     `13-review-remediation.md` at
                                     repository root (the "plan/"
                                     referenced by PROGRESS spec
                                     columns)

  `package/`                         Vendored js-aruco2 (MIT), the
                                     ArUco marker library --- not the
                                     OMR test kit; the test kit is
                                     `tests/fixture-factory/` +
                                     `scripts/` tooling

  Dependencies                       `exceljs`, `fflate`, `jspdf`,
                                     `jsqr`, `qrcode-generator`,
                                     vendored `js-aruco2` --- **no new
                                     dependency is needed anywhere in
                                     this integration plan**
  ---------------------------------------------------------------------

## 2.5 Governance inconsistencies found during baseline (fix during adoption, Section 4)

1.  **Board staleness.** The work-item board still lists P2.4--P2.9 and
    P3.1--P3.5 as `not started`, while the Session Log (Sessions 22--23)
    records them built, the Validation table records their gates green,
    and the status snapshot declares the codebase "functionally complete
    and verified". The board rows must be reconciled to the session log
    (status + done-on dates) in the same session that adopts this plan
    --- otherwise the next AI session will re-implement recognition
    features that already exist. This is exactly the v3 failure mode
    ("verify, don't trust summaries"), inverted: the *summary*
    understates the code.
2.  **Unticked acceptance checklists.** The Phase-1 checklists for P1.1,
    P1.5 and P1.6 have unticked boxes although the board marks those
    items done (Sessions 10--14). Tick them against the recorded green
    commands or state which criterion is genuinely unmet, per the update
    protocol's own rule 6.
3.  **D-068 numbering gap.** `PROGRESS.md` Session 40 cites decision
    "D-068" (per-student annotated bubble sheet) but `DECISIONS.md`
    contains no D-068 record (D-067 → D-069). Because the log is
    append-only, add the missing record under the reserved number (or a
    D-068-retro note) rather than renumbering anything.
4.  **External-audit artifact gap.** Session 42 dismissed audit findings
    C-04/C-05/C-06/C-14/C-15/C-16 as "unverifiable" because the
    referenced `Zedu_UX_Audit_Report.md` "does not exist in the repo".
    Two of those (C-05, C-16) were in fact fixed by Session 44's code,
    which validates the concern: findings that live only outside the
    repository cannot be tracked. Adopt the register into the repo
    (Appendix A).

## 2.6 v3-Phase 0 exit gate

## **Met.** Baseline commit recorded, tests recorded, the answer-key workflow's real state verified (Section 3), the OMR assets located (the repository's own templates + `tests/corpus/` kit; nothing external needs to be fabricated), and a verified inventory produced (this section). No feature work should begin until the governance adoption in Section 4 lands --- that is this plan's "scope lock".

# 3. v3 requirement → repository status matrix

Legend: **DONE** = exists and is tested (do not rebuild); **PARTIAL** =
exists with named gaps; **MISSING** = nothing exists; **GATED** =
deliberately deferred by a v3 decision that is still open.

## 3.1 v3 §3.1 in-scope items

  --------------------------------------------------------------------------------------
  \#            v3 requirement       Status        Evidence / gap
  ------------- -------------------- ------------- -------------------------------------
  1             Digital              **PARTIAL**   Answer-key CSV/XLSX import rejects
                text/document input                other formats with a named
                with explicit                      `unsupported-format` error
                unsupported-format                 (`answer-key-import.js`). No
                errors                             *question-source* input exists at all
                                                   --- E1.2 builds it on the same two
                                                   formats (D-03 consistency)

  2             Standardized         **MISSING**   No question content in the data
                question records +                 model; exam records carry metadata
                deterministic                      only (verified in `exam-form-view.js`
                validation                         / `exam-detail-view.js`)

  3             Teacher review and   **MISSING**   No review UI for questions --- E1.3
                approval before                    
                generation                         

  4             Deterministic        **MISSING**   Zero `shuffle` symbols in `src/`.
                question/option                    Answer-key "sets" today are
                shuffling,                         teacher-entered, not generated ---
                seed/version record,               E1.4
                set-specific keys                  

  5             Correct copy         **MISSING**   Pre-filled per-student packs are
                distribution and                   programme P4.2 (not started).
                validation                         Copy-count totals: E1.5 validates the
                                                   manifest arithmetic; per-student
                                                   printing stays P4.2

  6             Downloadable         **PARTIAL**   Sheet PDF export (`sheet-pdf.js`),
                examination package                key CSV export, results exports all
                                                   exist individually. No assembled
                                                   package + manifest + re-download
                                                   reproducibility --- E1.5

  7             Answer-key CSV/XLSX  **DONE**      Commit `3523dcc`:
                template, import,                  `answer-key-template.js`,
                validation preview,                `answer-key-import.js`,
                editable saved-key                 `answer-key-editor.js`,
                workflow, Quick Scan               `quick-scan-view.js` + 4 test suites.
                selection                          Residual gaps are refinements
                                                   (Section 6)

  8             Automated tests for  **DONE**      45 suites green
                pure logic,                        incl. `answer-key-import-selftest`,
                import/export                      `answer-key-template-selftest`,
                round-trips,                       `quick-scan-workflow-selftest`,
                persistence, scoring               `scoring`, `key-selection` suites
                regression                         

  9             Separate OMR         **DONE (dev   `npm run validate-adm`
                test-kit validation  tooling)**    (render→QR→markers→map→decode→score
                run                                round-trips ×4 templates), fixture
                                                   factory, 15-sheet real-test package,
                                                   robustness harness. Physical corpus
                                                   (P2.10) is the owner's remaining step

  10            Written limitation   **PARTIAL**   Honest inline labels exist
                report for                         (`SCANNING_NOT_YET_VALIDATED`,
                unsupported                        unsupported-format errors); no
                formats/workflows                  consolidated limitations document ---
                                                   E1.7
  --------------------------------------------------------------------------------------

## 3.2 v3 §3.2 out-of-scope items --- alignment check

  -------------------------------------------------------------------------
  v3 exclusion                    Repository alignment
  ------------------------------- -----------------------------------------
  PDF/DOCX answer-key import, OCR Aligned: implemented then removed on
                                  owner instruction in Session 44;
                                  `SUPPORTED_FORMATS = ['.csv', '.xlsx']`

  Cloud AI / accounts / telemetry Aligned with D-003 (local-first
                                  inviolable); no such code exists

  Handwritten recognition         Programme P5.5, behind a deferred
                                  trigger; verify-first design already
                                  recorded (D-017)

  IRT / advanced psychometrics    None present

  Learning-style labels, teacher  None present; note the existing *student*
  rankings, causal blame          ranking (P1.4) is a different, legitimate
                                  feature (score ordering), not a teacher
                                  ranking

  Curriculum bank + analytics     The repository's P1.5 analysis dashboard
  dashboard before the tag data   predates tags and computes only item
  model                           statistics --- acceptable; it must not
                                  grow tag-based findings until E4 lands
                                  (Section 9 guardrail)

  Real student OMR scanning       **Exists and is software-verified** (scan
  unless already in-repo and      → decode → grade → persist, round-trip
  passing tests                   proven on all four templates + a 15-sheet
                                  test); physical-sheet validation pending
                                  P2.10 --- recorded honestly in
                                  `validate-adm` output as
                                  `SCANNING_NOT_YET_VALIDATED`. This
                                  supersedes the v3 default (see D-02,
                                  Section 11)

  Decorative non-functional       Principle adopted (v3 §3.2 / Appendix A:
  buttons                         no feature may ship a dead control)
  -------------------------------------------------------------------------

## 3.3 Per-phase verdicts against v3 §4 exit gates

  ---------------------------------------------------------------------
  v3 phase                           Exit-gate verdict
  ---------------------------------- ----------------------------------
  Phase 0 --- baseline & scope lock  **MET** (Section 2; the
                                     repository's own continuity gate,
                                     Sessions 42--43, plus this
                                     verification)

  Phase 1 --- core exam generation   **NOT MET** --- the gate's teacher
                                     journey (source → review → ≥2
                                     reproducible sets → matching
                                     per-set keys → complete package)
                                     has no code behind it. This is
                                     Section 5's entire remit

  Phase 2 --- answer-key workflow    **MOSTLY MET** --- CSV/XLSX
                                     round-trips preserve canonical
                                     data; import never saves before
                                     confirmation; editor changes
                                     persist; Quick Scan grading
                                     regression suites pass. One gate
                                     clause --- "actual browser UI path
                                     is verified" --- is still open
                                     (Session 44 left browser smoke as
                                     optional); run it in the adoption
                                     session (Section 4, action A5)

  Phase 3 --- OMR synthetic test kit **MET on synthetic assets** (the
                                     intended blank sheets and key
                                     workbook are the repository's own
                                     frozen templates and canonical
                                     CSV, not external stand-ins); the
                                     v3 "Important limitation" clause
                                     (synthetic pass ≠ real-sheet
                                     proof) is already institutionally
                                     encoded
                                     (`SCANNING_NOT_YET_VALIDATED`)

  Phase 4 --- tagging                **NOT MET, correctly gated** on
                                     taxonomy decision D-04

  Phase 5 --- analytics              **PARTIAL** --- classical measures
                                     exist; guardrails do not (Section
                                     9)

  Phase 6 --- optional               Nothing scheduled; maps to the
                                     deferred-trigger register (Section
                                     10)
  ---------------------------------------------------------------------

------------------------------------------------------------------------

# 4. Governance integration (mechanics of adoption)

One short session makes the v3 roadmap part of the repository's existing
single-source-of-truth system. All six actions are documentation-only
(no application code), so they can land as one commit the owner reviews
and pushes.

**A1 --- Commit the source documents.** Add to the repository root, next
to the `01`--`13` plan files: `Exam_Platform_Master_Project_Plan_v2.md`
(source archive, per v3 §0) and
`Exam_Platform_Master_Project_Plan_v3_Implementation_Roadmap.md`. Also
add this document as `14-exam-platform-v3-integration-plan.md`. From
then on, spec references in the board use `14` plus section numbers,
exactly like the other plan files.

**A2 --- Board rows.** Append a new programme section to `PROGRESS.md`
§3 ("Phase E --- Exam production (v3 roadmap)") with these rows (IDs
deliberately do not collide with P0--P5; dependencies follow the
repository's board format):

  ---------------------------------------------------------------------------
  ID        Work item              Phase     Depends on   Status    Spec
  --------- ---------------------- --------- ------------ --------- ---------
  E1.1      Question bank +        E         P0.2         not       14 §5.1
            generation records:              (migration   started   
            migration v4                     runner)                
            (**questions and                                        
            generations** stores),                                  
            CRUD + selftest                                         

  E1.2      Digital source import  E         E1.1         not       14 §5.2
            (question CSV/XLSX):                          started   
            mapping confirmation,                                   
            label stripping, type                                   
            inference, policy                                       
            detection, preview +                                    
            confirmation                                            

  E1.3      Teacher review UI      E         E1.1, E1.2   not       14 §5.3
            (accept/reject/edit;                          started   
            original + approved                                     
            retained)                                               

  E1.4      Deterministic set      E         E1.1         not       14 §5.4
            generation engine                             started   
            (shuffle policy,                                        
            per-set seed streams,                                   
            per-set keys, set map,                                  
            frozen generation                                       
            record, quality                                         
            guards)                                                 

  E1.5      Examination package    E         E1.4         not       14 §5.5
            builder (manifest,                            started   
            per-set **question                                      
            papers** + sheets +                                     
            keys,                                                   
            student/teacher-only                                    
            split, ZIP,                                             
            byte-stable                                             
            re-download)                                            

  E1.6      Generation→OMR-kit     E         E1.4, P2.3   not       14 §5.6
            bridge validation                             started   
            (synthetic                                              
            fill→decode→score                                       
            round-trip,                                             
            **mutation-tested                                       
            net**)                                                  

  E1.7      Browser smoke +        E         E1.1--E1.5   not       14 §5.7
            consolidated                                  started   
            limitations report                                      

  E2.1      Answer-key import type E         3523dcc work not       14 §6.1
            inference (confirm                            started   
            **once per file**; no                                   
            silent guessing)                                        

  E2.2      Example workbook (≥10  E         D-05         not       14 §6.2
            marked EXAMPLE rows,                          started   
            **`EXAMPLE-` ID                                         
            prefix**; import                                        
            refuses them) ---                                       
            after D-05                                              

  E2.3      Import preview detail  E         ---          not       14 §6.3
            (per-set answers/types                        started   
            table)                                                  

  E4.1      Tag schema,            E         D-04         not       14 §8
            vocabularies, store                           started   
            fields --- after D-04                                   

  E4.2      Tag provenance         E         E4.1         not       14 §8
            (teacher /                                    started   
            AI-suggested +                                          
            reviewed) and                                           
            syllabus-vocabulary                                     
            prompt                                                  

  E4.3      Item identity &        E         E4.1, E1.4   not       14 §8
            set-map activation in                         started   
            analytics                                               

  E5.1      item-analytics         E         D-10         not       14 §9
            extensions (distractor                        started   
            counts, omit-vs-wrong,                                  
            minimum-N guard) ---                                    
            after D-10                                              

  E5.2      Report data-quality    E         E5.1         not       14 §9
            sections + evidence                           started   
            tiers                                                   

  E5.3      Tag/unit subscores +   E         E4.1, E5.1   not       14 §9
            blueprint coverage                            started   
  ---------------------------------------------------------------------------

**A3 --- Decision records.** Append to `DECISIONS.md` (proposed wording;
the owner approves by merging): **D-070** (v3 roadmap adopted as plan
file 14; two-track first-release scope per Section 11/D-01; v3-Phase vs
programme-Phase namespace rule), **D-071** (E1 canonical question schema
and generation record, Section 5.1), and the missing **D-068
retro-record** (Section 2.5 #3). Decisions that remain the owner's to
make (D-04, D-05, D-06, D-09, D-10 of the v3 register) are *not*
pre-written --- Section 11 lists what to decide.

**A4 --- Board reconciliation pass.** Fix the staleness and checklist
gaps found in Section 2.5 (items 1--2) in the same session, citing the
session-log entries as evidence. This is required before any E-item
starts, so the next AI session reads a truthful board.

**A5 --- Browser smoke of the v3-Phase 2 workflow.** Run the
headless-Chromium smoke over `/quick-scan` (template download, import
preview, save gating, editor) to close the one open clause of the
v3-Phase 2 exit gate ("actual browser UI path is verified"), and record
it in the Validation table per protocol rule 9.

**A6 --- Session log.** Log the adoption session per protocol Section 2
(worked on: programme revision; every file changed listed; no
application code touched).

------------------------------------------------------------------------

# 5. v3-Phase 1 integration --- the exam-generation vertical slice

## 5.0 Current state (why this is the build)

Verified: an exam record today is metadata only --- `name`, `maxMarks`,
`classId`, `examType`/`examNumber`, `instituteName`/`instituteLogo`,
`assignmentId`/`contextSnapshot`, `expectedTestId` (`exam-form-view.js`,
`exam-detail-view.js`). Questions exist only as answer-key rows (`id`,
`type`, `answerSheetColumn`, `answer` ...). There is no question text,
no options content, no source import, no shuffling, no seed, no package.
The v3 gate for this phase --- "a teacher can take one supported digital
source through review and generate at least two valid, reproducible sets
with matching per-set answer keys and a complete downloadable package;
the same seed/version and source version reproduce the same result" ---
therefore starts from zero content, but from a *very strong* substrate:
sheets, keys, scoring, scanning and reporting are all finished and
tested. The build is purely additive.

## 5.1 E1.1 --- Question bank data model

**What lands**

-   **Additive migration v4** creates **two** stores in `EvalBeeClone`
    (verified: the DB is at `version: 3` with a `STORES` + `MIGRATIONS`
    runner, so v4 is exactly the next step): `questions` (the bank) and
    `generations` (frozen generation records --- E1.4 freezes them, E1.5
    re-downloads from them). Creating `generations` now avoids a second
    migration later, and **both stores join the existing backup
    round-trip test** (mirror `exam-metadata-db-selftest.js`). *Rev 2:
    Rev 1's migration mentioned only `questions` --- review
    inconsistency #3.*
-   Canonical question record (this is D-071, the schema to freeze):

``` text
{ itemId          // stable identity, independent of any set/position
  examId          // scoped to the exam it was imported for (first release)
  status          // 'pending' | 'approved' | 'rejected'
  type            // BUILTIN_QUESTION_TYPES value, internal
  stem            // question text (typed numbering stripped at import — E1.2)
  options         // [{ optionId, defaultLabel:'A', text }] for choice types.
                  // optionId is the STABLE identity (never derived from
                  // content); defaultLabel is the letter printed when
                  // options are not shuffled
  answerOptionIds // correct optionId(s) — stored as option IDENTITY, never
                  // as a letter; each set's printed correct letter is
                  // DERIVED from where the optionId lands after that set's
                  // option shuffle. This removes the "transposed blindly"
                  // bug class by construction (numeric/decimal items keep
                  // their value fields instead)
  shuffle         // { options:'free'|'none', pinReason?, groupId? } —
                  // policy + import-detected reason, visible in review
                  // ('none' is forced for TRUE_FALSE; passage/reference
                  // groups share a groupId and move as a block)
  rev             // bumped on EVERY edit after approval; generations whose
                  // recorded sourceVersion no longer matches are stale
  marks, section, subject, selection,
  digits, decimalPlaces, invalid     // mirror the key fields scoring
                                    // already consumes
  difficultyTag   // teacher estimate ONLY — never the computed
                   // difficulty (v3 §6.3)
  source          // { file, format, rowIndex, raw } — the retained original
  provenance      // 'teacher' (Phase E1) — extended in E4.2
  createdAt / updatedAt }
```

**Rules baked into the schema:** unique `itemId`; required fields
validated (id, type, stem, and for choice types `answerOptionIds` must
resolve to declared options --- an answer pointing at a missing option
is a schema-level error); four-option MCQ remains the first-release
default (v3 Phase 1 task 4) but the model carries whatever the source
states; **letters are never stored on the item** (they are derived per
set --- §5.4 #4); `rev` increments on every edit of an approved item; no
tag fields beyond `difficultyTag` until D-04. **Tests:** migration
upgrade v3→v4 creating both stores and preserving legacy rows; CRUD;
validation rejections (incl. answer→missing-option, duplicate option
text); rev-bump + stale-derivation behaviour; backup round-trip extended
to both stores. **Files:** `src/db/evalbee-clone.js`,
`src/utils/question-schema.js` (new), `tests/question-bank-selftest.js`
(new).

## 5.2 E1.2 --- Digital source import

**Mirror the architecture the repo just proved for answer keys** (same
conventions, same preview discipline --- this is what makes the
integration seamless and reviewable). Rev 2 hardening from the owner's
review is folded in throughout:

-   New `src/services/question-import.js`: `detectFormat` (CSV/XLSX
    only), `extractQuestions(input)` → canonical question records +
    classified issues (errors block, warnings flag);
    `buildQuestionTemplate*` in a new `question-template.js` (blank
    template + Instructions sheet).
-   **Stable IDs by template design (Rev 2):** the template ships a
    **pre-numbered ID column** and re-import matches on that `itemId`.
    IDs are never derived from content hashing --- a hash-derived ID
    would fork an item whenever a typo is fixed. Rows without an ID
    (hand-made sheets) get IDs on first import and keep them for life.
-   **One column per option (A--E, variable count)** --- not a single
    options cell. Type inference at import uses the **option count as
    primary evidence** (stronger than the answer letter): 4 filled
    option columns → `MCQ_4` candidate; `T`/`F`/boolean cells →
    `TRUE_FALSE`. The internal `type` column is **not required** in the
    teacher-facing template; inferred types are confirmed **once per
    file** ("all 50 rows look like 4-option MCQ --- confirm?"), not as
    one warning per row. *(Rev 2: the inference rule now lives here,
    self-contained --- review inconsistency #2; E2.1 keeps only the
    answer-key-importer side.)*
-   **Typed-label stripping (Rev 2):** leading `A)`, `A.`, `(A)` on
    options and `Q4.`/`4.` numbering on stems are removed at import ---
    otherwise a shuffle prints "B. A) Paris". The preview shows exactly
    what was stripped per cell; stripping is conservative (only when the
    label matches the column-implied letter or the sequential position)
    and ambiguous cases raise a warning instead of guessing.
-   **Header mapping shown for confirmation (Rev 2):** the detected
    header→field mapping is displayed for the teacher to confirm or
    correct --- no silent aliasing.
-   **Shuffle-policy detection at import (Rev 2):** option text matching
    "All of the above" / "None of the above" / "Both A and B" /
    letter-references, stems cross-referencing other questions ("see
    Q3"), and shared-passage groups are detected and stored as the
    item's `shuffle` policy (E1.1) with a visible warning; TRUE_FALSE
    gets a fixed option order by type. These are warnings, never errors.
-   **Validation matrix (Rev 2):** *errors* --- duplicate option text
    within a question, blank option, answer pointing at a missing
    option, missing/invalid required fields; *warnings* --- duplicate
    stems, references to figures/diagrams (content is text-only),
    shuffle-policy detections. Errors block the row; warnings flag it
    for review.
-   View: `src/views/exams/question-import-view.js`, route
    `/exams/import?id=` (registered in the exams feature module the same
    way existing routes are).
-   **Honest unsupported formats:** `.pdf`, `.docx`, images → a named
    `unsupported-format` error with the supported list (v3 §3.1 item 1;
    the repo already does exactly this for answer keys --- reuse the
    message pattern and i18n keys).
-   **Preview --- per section and type (Rev 2):** counts are shown **per
    section and per type** --- questions have no sets at import time
    (review inconsistency #1). The preview also lists stripped labels,
    detected mappings and per-row issues; **save only after explicit
    confirmation**; duplicates resolved **per item with an old-vs-new
    diff** (not one blanket replace/keep/cancel), never silent overwrite
    (mirrors `_confirmImport`).
-   **Export safety (Rev 2):** exported CSV/XLSX cells carrying free
    text (stems, options) get formula-injection prefixing (`'` before
    leading `=`, `+`, `-`, `@`).
-   **Spreadsheet-quirk tests (Rev 2):** boolean cells for TRUE/FALSE;
    numbers read from raw text (not floats --- `0012` stays `0012`);
    merged and hidden sheets; CRLF, BOM and encoding variants; non-Latin
    and RTL round trips.
-   **No new dependency** (`exceljs` already in the tree).

**Tests:** `tests/question-import-selftest.js` --- parse + validation
matrix (every error/warning above), unsupported-format error,
preview-before-persistence gate, per-item duplicate diff,
label-stripping cases (including the ambiguous non-strip warnings),
per-file type-inference confirmation, spreadsheet-quirk matrix,
round-trip of the exported template.

## 5.3 E1.3 --- Teacher review

-   New `src/views/exams/question-review-view.js` (`/exams/review?id=`):
    lists pending questions with the original source row beside the
    normalized record; per-item **Accept / Reject / Edit**; both
    `source.raw` and the approved fields are retained (v3 Phase 1 task
    5); nothing with `status !== 'approved'` can enter generation (that
    assertion is a test, not a comment).
-   Edit reuses the field-control patterns of `exam-form-view.js` /
    `answer-key-editor.js`; i18n keys in `src/i18n/en.js` under a
    `questions.*` namespace.
-   **Bulk review affordances (Rev 2):** "accept all clean" (every row
    without issues); a filter by issue type; a live progress counter
    (approved / total); **undo for reject** (pending state restored from
    `source`); **approval blocked while any error exists**. Each row
    also shows its `shuffle` policy and any stripped labels, and a
    preview renders the question **as it will print** (the same renderer
    the package uses --- E1.5).

## 5.4 E1.4 --- Deterministic generation engine

The heart of v3-Phase 1. New `src/services/exam-generation.js`, pure
functions, no DOM/IDB. Rev 2 turns the Rev 1 sketch into a
construction-grade spec:

1.  **Seeded PRNG + independent per-set streams (Rev 2):** reuse the
    repo's seeded-generator pattern (`audit-sample.js` mulberry32) ---
    hand-rolled, no dependency. Each set's seed is **derived from the
    master seed plus the set index**, with **separate named streams for
    question order and option order** --- so adding a set, or changing
    option policy, never perturbs the other sets. Record
    `{ seed, algorithmVersion, sourceVersion }`; the generation seed
    stays separate from any synthetic-test seed (v3-Phase 3 task 5).
2.  **Shuffle policy honoured (Rev 2):** shuffling defaults to **within
    a section, never across sections**; `TRUE_FALSE` keeps its fixed
    option order; items whose policy is `pinned` (detected at import:
    "all/none of the above"-class options, letter references) are
    excluded from option shuffling; passage/cross-reference **groups
    block-shuffle as a unit**, so "see Q3" stays correct in every set.
3.  **Fisher--Yates only (Rev 2):** every reorder is a Fisher--Yates
    walk over inputs **sorted by `itemId` first** (IndexedDB return
    order is not a contract); `sort(randomComparator)` is banned by
    convention and caught in review.
4.  **Letters derived, never transposed (Rev 2 --- the structural
    fix):** an item's answer is stored as `answerOptionIds` (E1.1); a
    set's printed correct letter is **derived** by looking up where that
    `optionId` landed in the set's option order. Likewise
    `answerSheetColumn` is **derived from the printed position by one
    shared function** (`columnForPosition(p)`) used by key
    serialization, sheet rendering and E1.6 --- the column is never
    carried per item. There is nothing left to transpose.
5.  **Frozen generation record (Rev 2):** persisted to the new
    `generations` store:
    `{ generationId, examId, createdAt, seed, algorithmVersion, sourceVersion, setSeeds, setMaps (printedPosition → itemId → optionOrder), contentSnapshot (canonical approved content at generation time), templateChoice, copyPlan, attemptCount, guardsReport }`.
    `sourceVersion` = hash of the **canonical serialization sorted by
    `itemId`**. Reading a record with an **unknown `algorithmVersion` is
    refused** with an explicit error --- never silently re-rendered
    differently. Editing an approved item bumps its `rev` (E1.1) and the
    hash mismatch marks existing generations **stale** in the UI (warn;
    never block re-downloading an already-generated paper).
6.  **Quality guards with deterministic retries (Rev 2):** minimum
    inter-set difference (a cap on positions identical across any two
    sets), a cap on same-letter correct-answer runs, and a
    letter-distribution skew bound. Retries re-derive from
    `(seed, setIndex, attempt)` --- fully reproducible --- and
    `attemptCount` + guard outcomes are recorded in the generation
    record.
7.  **Cross-set invariants (Rev 2):** every set contains the **same
    `itemId` multiset**; total and per-section marks are **equal across
    sets and equal to `maxMarks`**; keys complete for every set. Any
    violation aborts generation before anything persists.
8.  **Early limits check (Rev 2):** question count vs the selected
    template's cap, and option count vs the sheet's bubbles, are checked
    **when generation starts** --- not only at packaging (D-08
    respected: enforced only because OMR sheets are the chosen output).
9.  **Dry run, then commit (Rev 2):** generation produces an
    **in-memory** result; the view shows a **set-comparison** screen
    (side-by-side printed orders and keys); persistence happens only on
    explicit confirm, in **one IndexedDB transaction spanning all
    affected stores** (`keySets` + `generations`) --- never partially.
10. **Regeneration (Rev 2):** every generate creates a **new generation
    record** (history retained). If scored results exist against the key
    set about to be replaced → **warn + explicit confirmation**, never
    silent replacement. Verified grounding: results today carry `setId`
    but no key-version pin (`results.js` `validateResult`) --- E1.4
    verifies the linkage and, if needed, pins the key set id
    **additively** (no existing shape modified).
11. **Output = canonical `sets`** exactly like `answer-key-csv.js`
    produces, persisted through the **existing** `createKeySet` path
    keyed to the exam --- after this, `/scan`, `/quick-scan`, results
    and reports work with zero changes, because the keys look exactly
    like hand-entered ones.
12. **Validation pass** (v3 task 8): every generated set re-validated
    against the printed-order questions --- now including **option text
    at each printed position** (Rev 2: letters alone are not enough) ---
    option counts, letters in range, columns unique and contiguous (via
    the one `columnForPosition` function), keys complete; any failure
    aborts before keys are persisted.

**Tests (`tests/exam-generation-selftest.js`):** determinism (same seed
→ identical set maps, byte-equal serialized keys); different seed →
different orders; **golden-file test** (fixed fixture + fixed seed →
exact expected hash --- Rev 2); **property-style sweep over many seeds,
sizes and type mixes, including the edge cases 1 question, 2 options and
everything-pinned** (Rev 2 --- §5.9); option-shuffle correctness
asserted on **option text at each printed position** (not just letters);
policy cases (pinned options stay put, TRUE/FALSE fixed, groups move
together, sections never interleave); column invariants via
`columnForPosition`; guards firing and retry determinism; cross-set
invariants; two-set minimum (v3 gate); rejection cases (invalid/pending
questions cannot enter); stale-marking on approved-item edit;
unknown-`algorithmVersion` refusal.

## 5.5 E1.5 --- Examination package builder

New `src/services/exam-package.js` + a "Generate package" action on the
exam detail view (a new section in `exam-detail-view.js` --- additive,
the existing sections stay):

-   **Package contents (Rev 2 --- the package now contains the exam):**
    `student/` and `teacher-only/` folders plus a short `README.txt`:
    -   `student/` --- per-set **printable question paper** (new; the
        shuffled questions are the whole point and Rev 1 omitted them),
        per-set **sheet PDF** (existing `sheet-pdf.js` +
        `sheet-templates.js` facade, template chosen per question count,
        D-08 honoured), and nothing else. The question paper is **HTML
        with print CSS and `dir="auto"`** --- the browser's own
        layout/print engine avoids jsPDF's font-embedding problems with
        non-Latin and right-to-left text, at zero new dependencies.
        Student files carry an **opaque set label only ("Set A") --- the
        seed appears nowhere in student-facing files**.
    -   `teacher-only/` --- per-set **answer-key CSV** (existing
        serializer), per-set **key with option text** (letters + option
        text for human spot-checking --- Rev 2), the **manifest** (seed,
        algorithmVersion, sourceVersion, per-set copy counts, checksums,
        template choices), the **generation record**, and the
        **interleaved handout order** (Rev 2). Keeping the seed here
        settles **D-09 by construction**: reproducibility metadata stays
        with the teacher; students get an opaque label.
-   **Copy distribution (Rev 2):** the remainder rule is documented and
    implemented (31 students over 3 sets → 11/10/10), **spares are kept
    separate from the entered count**, and the manifest includes an
    **interleaved handout order** (A, B, C, A, B, C, ...) so
    neighbouring students get different sets. Totals validate exactly to
    the entered student count (v3 Phase 1 acceptance); per-student
    *pre-filled* packs remain programme P4.2 and are out of this slice.
-   **Byte-stable re-download (Rev 2 --- engineered, not assumed):**
    re-download re-renders from the **stored generation record**
    (snapshot + set maps + template choice) --- never a fresh shuffle.
    Verified grounding: `sheet-pdf.js` currently constructs jsPDF
    **without** a pinned creation date or document ID, and fflate stamps
    zip entry mtimes --- so E1.5 pins the jsPDF date/ID, sets a
    **constant entry mtime**, **sorts entries**, and fixes the
    compression level. If raw-byte equality proves fragile in practice,
    the selftest asserts **per-file SHA-256 content hashes** instead of
    raw bytes.
-   ZIP assembly with **`fflate`** (already a runtime dependency,
    already used for per-student PDF zips).

**Tests:** `tests/exam-package-selftest.js` --- zip contents equal the
manifest list (no phantom files), **no seed material under `student/`**
(Rev 2), copy-count arithmetic incl. the remainder rule and spares
separation, re-download byte-stability (raw bytes or content hashes, as
decided above), **stale-generation re-download warns but renders from
the snapshot**, template-cap enforcement, question-paper HTML contains
every printed question with `dir="auto"` (Rev 2).

## 5.6 E1.6 --- Generation→OMR-kit bridge validation

Extend `scripts/validate-adm-templates.mjs` (or a sibling script
`validate-generation.mjs`) with a **generation round-trip**: generate a
two-set exam from a fixture question bank → render the set sheets →
paint fills from the *generated* per-set keys (fixture factory) → decode
through the **real** scan path → score → assert full marks. This is the
v3-Phase 3 "mapping from each generated set's printed-order key to the
OMR workbook" clause, implemented with the repository's own kit.

Rev 2 hardening --- the net must be proven to catch the fish:

-   **Option-text assertion (Rev 2):** the round-trip asserts the
    **correct option text at each printed position** (decoded from the
    fill pattern against the fixture), not just that letters match --- a
    key with right letters and wrong text must fail.
-   **Mutation check (Rev 2):** a test **deliberately breaks the column
    mapping** (and, separately, the option order) and proves the
    round-trip **fails**. A safety net that has never caught anything is
    decoration; this makes E1.6 self-verifying.

## 5.7 E1.7 --- Browser smoke + limitations report

-   Headless-Chromium smoke of the whole slice (import → review →
    generate → package download), recorded per protocol rule 9.
-   `docs/limitations.md`: the consolidated honest list (unsupported
    formats; synthetic vs physical evidence boundary; example rows;
    tolerance policy) --- v3 §3.1 item 10 and §8 checklist item 15.

## 5.8 v3-Phase 1 exit gate --- mapped to verification

  ---------------------------------------------------------------------
  Gate clause                        Proven by
  ---------------------------------- ----------------------------------
  One supported digital source       E1.2 + E1.3 browser smoke
  through review                     

  ≥ 2 valid reproducible sets,       `exam-generation-selftest`
  matching per-set keys              (two-set case + determinism)

  Complete downloadable package      `exam-package-selftest` (manifest
                                     = contents)

  Same seed/version and source       determinism + **golden-file hash
  version reproduce the same result  test** + snapshot-based
                                     re-download stability (§5.4 #5,
                                     §5.9)
  ---------------------------------------------------------------------

## 5.9 Test hardening additions (Rev 2, owner review)

Cross-cutting additions that live beside the per-item test lists above:

-   **Property-style sweep** (`tests/exam-generation-selftest.js`): many
    seeds × sizes × type mixes in one deterministic loop; explicitly
    includes the degenerate cases --- **1 question, 2 options, and
    everything pinned** (nothing to shuffle must still yield valid sets
    with identical item multisets and complete keys).
-   **Golden-file test:** a fixed fixture + fixed seed must produce an
    **exact expected hash** of the serialized generation output. Any
    unintended algorithm change breaks the build instead of silently
    changing printed papers.
-   **Mutation checks:** deliberately corrupt the column mapping and the
    option order in test copies; E1.6 must fail --- proving the safety
    net works.
-   **Round-trip texts:** E1.6-style assertions check **option text at
    each printed position**, not letters alone.
-   The suite count only grows (protocol rule 8) --- these extend
    existing suites, they do not replace them.

------------------------------------------------------------------------

# 6. v3-Phase 2 refinements (the remaining 10%)

## 6.1 E2.1 --- Answer-key import type inference, confirmed once per file (v3 §2.1)

*Rev 2 re-scope:* the **question-import** side of inference now lives
self-contained in E1.2 (inference from option count, confirmed once per
file) --- resolving review inconsistency #2. What remains here is the
**existing answer-key importer** (`answer-key-import.js`), where `type`
is still a **required** column (verified: `validateQuestionType` throws,
import errors block the row). The v3 decision says the teacher-facing
workbook must not *require* it, while the internal model still needs it:

-   `type` becomes optional at the *header* level. If absent, infer
    **only from safe evidence**: a single letter in A--D → `MCQ_4`
    *candidate*; `T`/`F`/`true`/`false` → `TRUE_FALSE`; numeric →
    `NUMERICAL` *candidate*.
-   **Confirm once per file (Rev 2):** a single file-level confirmation
    ("all 50 rows look like 4-option MCQ --- confirm?") instead of one
    warning per row; the inference summary lands in the preview. A
    single letter A--D is ambiguous if 5-option items exist, so the
    confirmation states the evidence and the teacher corrects exceptions
    in the editor (inferred cells highlighted).
-   Ambiguous evidence (multi-letter, blank answer, unrecognized) → row
    flagged for review, **not** guessed (v3 §2.2: "never silently guess
    a type; a blank or ambiguous answer must not be silently
    converted").
-   Regression: the canonical 8-column CSV with explicit `type`
    continues to import exactly as today --- the existing
    `answer-key-import-selftest` cases must pass unchanged.

## 6.2 E2.2 --- Example workbook (decision D-05 first)

The v3 discussions require ≥10 clearly-labelled illustrative rows that
can never contaminate live data. Proposed contract (owner approves as
D-05): a *separate* "Example workbook" download button; rows carry an
`EXAMPLE` column set to `TRUE`; `answer-key-import.js` **refuses** any
row flagged `EXAMPLE` with an explicit error naming the rows, unless the
teacher deliberately strips the flag (a conscious act in the editor,
logged as an issue). Prefer a shuffled Set 02 mapping to the same item
identities to teach set scrambling (v3 §2.2), with all sample answers
marked illustrative. **Rev 2 --- second EXAMPLE signal:** rows also
carry an **`EXAMPLE-` prefixed ID** (e.g. `EXAMPLE-Q01`); the importer
refuses on **either** signal --- the column can be deleted by a
well-meaning teacher, but the ID prefix survives round-trips and is
checked even when the column is gone.

## 6.3 E2.3 --- Preview detail

The import preview currently shows counts + issues (verified). Add a
collapsible per-set table (question id, inferred/internal type, answer,
column) so the teacher sees what will be saved --- v3 import-workflow
step 4 ("preview sets, question counts, answers, internal types"). Pure
view-layer change in `quick-scan-view.js`; the preview data already
carries the sets.

## 6.4 Explicitly NOT in this tranche

## **D-06 (fill-in-the-blank `|` variants, numeric tolerance)** --- verified current behaviour: `NUMERICAL` compares digit-normalized strings (sign/leading-zeros stripped) and `DECIMAL` compares at the key's decimal places; both are exact. Any tolerance policy changes scoring behaviour, so it requires its own owner decision and a superseding record --- do not implement speculatively. **Tag columns in the workbook** --- blocked on D-04 by design.

# 7. v3-Phase 3 --- OMR test kit: status and the remaining physical gate

## 7.1 What is already accomplished (verified, do not rebuild)

The v3 roadmap treats "the supplied OMR package" as a separate
synthetic-sheet generator to be kept developer-facing until the core is
stable. The repository has already gone further and *integrated* the
equivalent capability as tested tooling:

  ---------------------------------------------------------------------------
  v3-Phase 3 task                Repository reality
  ------------------------------ --------------------------------------------
  Preserve the package as a      Vendored `package/` is js-aruco2 (MIT,
  baseline before refactoring    replaceable per D-020); the kit itself is
                                 in-repo tooling under version control with
                                 45 suites guarding it

  Obtain the exact blank OMR     The blank sheets are the repository's own
  PDF + key workbook             frozen templates (12: 8 EVB + 4 ADM,
                                 immutable IDs per D-026); the key workbook
                                 is the canonical CSV/XLSX just shipped in
                                 `3523dcc` --- no external assets to hunt
                                 for, nothing fabricated

  Run the original kit           `npm run validate-adm` prints per-template
  unchanged, save console        PASS/label output;
  results                        `tmp-adm/scan-results/VERIFICATION-LOG.md`
                                 is a running log

  Map each generated set's       **This is the one genuinely new piece** ---
  printed-order key to the OMR   E1.6's generation round-trip (Section 5.6)
  workbook                       

  Keep the synthetic seed        Adopted as an E1.4 rule (Section 5.4 #1)
  separate from the exam         
  randomization seed             

  Verify geometry, pixel         `check-sheet-print` 120/120; fixture factory
  tolerances, ground truth,      determinism (SHA-256); scoring round-trips;
  workbook recalculation         harness clean 100% / degraded 98.33% /
                                 silent 0.000%

  Integrate only as an optional  E1.5's package builder emits sheets through
  post-generation action         the same facade; validation stays a script
                                 (developer-facing), never a blocking UI step
  ---------------------------------------------------------------------------

## 7.2 The one open item --- the physical corpus gate (P2.10)

This is an **owner** task, already prepared as a kit and already the
repository's own next action (Status Snapshot): print
`tests/corpus/Zedu-OMR-25Q.png`, fill the six predefined sheets per
`tests/corpus/truth.csv`, photograph them, drop them into
`tests/corpus/images/`, run `npm run corpus-gate`. It needs the owner's
printer and camera --- the AI cannot do it --- so it runs **in
parallel** with the E1 build (Section 12). Until it passes, every
synthetic result stays honestly labelled `SCANNING_NOT_YET_VALIDATED`,
exactly as the v3 roadmap demands ("passing this phase does not
establish that Zedu can scan and grade real students' OMR sheets").

------------------------------------------------------------------------

# 8. v3-Phase 4 --- Question tagging foundation (decision-gated)

**Blocked on v3 decision D-04 (tag taxonomy). Do not build persistent
tag storage before it is resolved** --- this is an explicit v3 §2.2
"conflict that must not be hidden": the ten-field worked workbook
(Topic, Subtopic, Chapter, Difficulty, Bloom, CLO, Knowledge Dimension,
Competency/Skill, Application Context, Assessment Focus) versus the
later recommendation to drop Assessment Focus, demote Competency/Skill
to notes, and keep the *required* set small with controlled
vocabularies. The repository currently has **none** of these fields
(verified: `difficultyTag` doesn't even exist yet --- E1.1 introduces it
as the single teacher-side estimate), so nothing needs un-building; the
decision only gates what E4 adds.

**Proposed resolution for the owner (recommendation, not a decision):**
required analytical set = Topic, Subtopic, Chapter, Difficulty Level,
Bloom Class, CLO (stored as code, descriptions in one lookup); optional
free-text notes = Competency/Skill; drop Assessment Focus; everything
selected from teacher-maintained controlled vocabularies. Small required
set first; fields can be added additively later (additive migrations
make widening cheap).

**Work when approved:**

-   **E4.1** --- tag fields on the question items (E1.1 store) +
    vocabulary store (teacher-maintained lists) + controlled-value
    validation; versioned mapping from workbook columns (v3 D-11).
-   **E4.2** --- provenance: every tag value records
    `provenance: 'teacher' | 'ai-suggested'` and `reviewed` state; **AI
    suggestions select only from the teacher's vocabulary lists**,
    unrecognized values are flagged, never accepted as facts (v3 §4
    Phase 4 task 4). The delivery mechanism mirrors the already-shipped
    `buildAiPrompt` pattern: a copy-paste prompt outside the app
    (D-07/D-003 --- no app-to-cloud calls, ever).
-   **E4.3** --- item identity activation: analytics group by `itemId`
    across sets via the E1.4 set map (tags attach to the item, never to
    a set position --- v3 §6.2/§6.3).
-   **Invariant enforced by test:** missing/rejected tags never change
    any score --- a dedicated selftest scores identical results with and
    without tags on the same reads (v3 Phase 4 task 8).

------------------------------------------------------------------------

# 9. v3-Phase 5 --- deterministic analytics guardrails (decision D-10 for thresholds)

Current, verified (`item-analytics.js`): difficulty (correct/scored),
point-biserial discrimination, three flag classes (low-discrimination \<
0.20, extreme difficulty \< 0.05 / \> 0.95, wrong-key-suspect),
attempts, excludedCount for invalid/subjective. Raw responses
(`reads[]`) are already retained per result (D-025) --- the v3's
foundational data requirement is met.

**Gaps to close:**

-   **E5.1** --- extend `computeItemStats`: per-option **distractor
    counts** (the reads carry per-option fill ratios --- the data is
    already there), **omit rate vs wrong-response split** (currently
    lumped into "scored"), **minimum-N guard**: below the D-10 threshold
    emit `"insufficient-evidence"` instead of a diagnosis (never NaN,
    never a judgement on 4 students), and **every computed fraction
    carries its numerator/denominator** in the returned object so views
    *must* display them.
-   **E5.2** --- report layer: a data-quality section (counts, key
    version, voided items, coverage) and **evidence tiers** on any
    finding: observation / rule-based pattern / hypothesis --- with
    wording that never presents a hypothesis as a cause (v3 §4 Phase 5
    guardrails, adopted verbatim).
-   **E5.3** --- tag/unit subscores with counts + uncertainty
    indicators, and planned-vs-assessed blueprint coverage --- **only
    after E4.1** (tags must exist before anything claims to analyze
    them; v3 §3.2 explicitly excludes a tag-based dashboard before the
    data model is approved).
-   Voided-item accounting (v3): the INVALID outcome already credits all
    students and is excluded from difficulty/discrimination with a
    count; E5.2 surfaces it in reports explicitly.

**Not building (v3 guardrails adopted as prohibitions):** no IRT for
small classes; no learning styles, teacher scores/rankings or causal
blame; remedial recommendations link only to teacher-linked resources or
say "No resource linked"; no cross-exam trends without anchor items and
a defensible threshold.

------------------------------------------------------------------------

# 10. v3-Phase 6 --- optional enhancements

Nothing to integrate. The v3's optional list maps one-to-one onto the
repository's existing deferred-trigger register (plan/11 §11.5 +
D-003/D-017): AI provider integration → the copy-paste prompt already
satisfies the current need, any in-app AI needs the D-07
privacy/architecture decision first; PDF/DOCX import + OCR → explicitly
removed from scope by the owner in Session 44 (and by v3 D-03); `.xltx`
→ not before the owner reopens D-03; real OMR recognition → exists,
pending the physical gate; advanced analytics → behind D-10/D-04;
accounts/cloud/telemetry → forbidden by D-003 unless an explicit
architecture decision reopens it. **Each remains behind its own
trigger + decision record --- exactly what both documents already
require.**

------------------------------------------------------------------------

# 11. Decision register reconciliation (v3 D-01 ... D-12)

  ----------------------------------------------------------------------------------
  v3 ID          Decision needed     Verified repository         Action
                                     position                    
  -------------- ------------------- --------------------------- -------------------
  D-01           What is the real    Repository targets v1.0 =   **Open --- the one
                 first-release       OMR grading gate (M3,       blocking decision
                 product?            blocked only on P2.10       for E1.**
                                     physical corpus); v3        Recommended:
                                     targets the                 two-track --- the
                                     digital-source→package      OMR v1.0 gate
                                     workflow                    completes on the
                                                                 owner's physical
                                                                 corpus while E1
                                                                 ships as its own
                                                                 reviewable
                                                                 deliverable on top
                                                                 of the same
                                                                 platform. Record as
                                                                 part of D-070

  D-02           Real OMR grading in v3 default: No (kit is      Record the
                 the first release?  synthetic-only).            supersession in
                                     **Repository reality        D-070; keep the
                                     supersedes the default**:   honest labels;
                                     scan→decode→grade→persist   complete P2.10
                                     exists and is               
                                     software-verified on all    
                                     four templates + a 15-sheet 
                                     test; physical validation   
                                     pending P2.10, honestly     
                                     labelled                    

  D-03           Answer-key file     **Settled in Session 44**:  No action; quote
                 formats             CSV + XLSX only; DOCX/PDF   Session 44 in D-070
                                     implemented then removed on 
                                     owner instruction; `.xlsx`  
                                     (ExcelJS), not `.xltx`      

  D-04           Final tag taxonomy  Nothing built; ten-field    Owner decision
                                     workbook vs reduced-set     before E4;
                                     conflict unresolved         recommendation in
                                                                 Section 8

  D-05           Example workbook    Not built (2 blank          Owner decision
                 behaviour           structural starter rows     before E2.2;
                                     only, no example rows)      contract proposed
                                                                 in Section 6.2

  D-06           Fill-in-the-blank   Current numeric scoring is  Owner decision
                 scoring / tolerance exact-match (verified in    if/when
                                     `scoring.js`); no FILL_IN   fill-in-the-blank
                                     type exists                 questions are
                                                                 wanted; any change
                                                                 is a scoring
                                                                 superseding record

  D-07           AI                  **Settled in practice**:    No action
                 tagging/narration   copy-paste prompt           
                 architecture        (`buildAiPrompt`), teacher  
                                     review, no app-to-cloud     
                                     calls, D-003 local-first    

  D-08           Set limit           Template question caps      Encode in E1.5: cap
                                     exist (S50...S200; QR       enforced only when
                                     carries Q-count); no limit  OMR sheets are the
                                     is imposed on non-OMR exams selected output

  D-09           Seed visibility     No seed mechanism exists    **Resolved by
                                     yet                         construction in Rev
                                                                 2 (E1.5):** the
                                                                 seed and all
                                                                 reproducibility
                                                                 metadata live only
                                                                 in `teacher-only/`;
                                                                 student-facing
                                                                 papers and sheets
                                                                 carry an opaque set
                                                                 label ("Set A").
                                                                 Residual owner
                                                                 choice: whether the
                                                                 teacher-only
                                                                 manifest is also
                                                                 printed or stays
                                                                 digital --- decide
                                                                 at E1.5 review

  D-10           Analytics evidence  No minimum-N guard exists   Decide before E5.1
                 thresholds                                      goes user-facing
                                                                 (recommendation:
                                                                 \<10 responses per
                                                                 item →
                                                                 "Insufficient
                                                                 evidence")

  D-11           Workbook tag        Blocked by D-04             Fold into E4.1's
                 storage                                         versioned mapping

  D-12           Student-response    No AI calls; result card    No action;
                 privacy             renders offline from        re-affirm if
                                     `file://`; identifiers      narration is ever
                                     never leave the browser     approved
                                     (D-003)                     
  ----------------------------------------------------------------------------------

**New DECISIONS.md records to append during adoption (A3):** D-070
(roadmap adoption + two-track scope + namespace rule), D-071 (question
schema & generation record), plus the D-068 retro-record. Later records
land with the work that decides them (D-072 type-inference rule with
E2.1, etc.), never before.

------------------------------------------------------------------------

# 12. Sequencing, effort, and immediate next actions

## 12.1 Recommended order

  -------------------------------------------------------------------------
  Order            Session(s)       Content            Why this order
  ---------------- ---------------- ------------------ --------------------
  1                0.5              Governance         Scope lock; closes
                                    adoption           the one open
                                    (A1--A6) + browser v3-Phase 2 gate
                                    smoke of the       clause; fixes the
                                    v3-Phase 2 card    stale board before
                                                       anything reads it

  2                1.5              E1.1 + E1.2 (both  Data model and
                                    stores; import     import first ---
                                    with mapping       review and
                                    confirmation,      generation both
                                    label stripping,   consume them; E1.2
                                    inference, policy  is now
                                    detection)         self-contained
                                                       (inconsistency #2
                                                       closed)

  3                1.0              E1.3 (review UI    v3 gate requires
                                    incl. bulk         review before
                                    affordances)       generation exists

  4                1.5              E1.4 (generation   The core; pure
                                    engine: policy,    functions, testable
                                    streams, guards,   without UI; Rev 2
                                    frozen record,     made it
                                    dry-run commit)    construction-grade

  5                1.0              E1.5 (package:     Consumes E1.4's
                                    question papers,   records; Rev 2
                                    student/teacher    filled the
                                    split,             question-paper gap
                                    byte-stability)    

  6                0.5              E1.6               Safety net and
                                    (mutation-tested   honest reporting
                                    bridge             close the v3-Phase 1
                                    validation) + E1.7 gate
                                    (smoke +           
                                    limitations)       

  7                0.5              E2.1 (answer-key   Small, independent
                                    inference,         of E1; lands
                                    once-per-file      v3-Phase 2's
                                    confirm) + E2.3    residual
                                    (preview detail)   

  ---              1.0              E2.2 after D-05    Example workbook

  ---              2.0              E4.1--E4.3 after   Tagging
                                    D-04               

  ---              1.5              E5.1--E5.3 after   Analytics guardrails
                                    D-10 (E5.3 also    
                                    after E4)          
  -------------------------------------------------------------------------

**First tranche ≈ 7--8 sessions** (Rev 2 hardening added ≈ 1). Each
session ends with the protocol steps (tick checkboxes against green
commands, update snapshot/board/log, append Work_Log; validation counts
only grow --- rule 8).

## 12.2 The parallel owner track (runs alongside, no AI needed)

Print → fill → photograph → `npm run corpus-gate` (P2.10). This is the
repository's v1.0 release gate *and* the v3's real-sheet honesty clause
at once --- the two programmes converge on the same physical task.
Nothing in E1 blocks it and it blocks nothing in E1.

## 12.3 Immediate next actions

**Owner:** 1. Approve the two-track D-01 scope and the plan-file
adoption (Sections 4 and 11) --- one review of the adoption commit. 2.
Start the P2.10 physical corpus collection (the kit and command above).
3. When convenient (not blocking E1): decisions D-04, D-05, D-10 --- and
D-09's one residual choice (print the teacher-only manifest or keep it
digital), taken at E1.5 review. *(Rev 2: D-09's core question --- seed
vs students --- is settled by construction in E1.5.)*

**Implementation AI (next session = adoption, nothing else):** 1.
Execute A1--A6 exactly; touch no application code. 2. Then begin E1.1 in
the following session, one phase at a time per the v3 control rule ---
the v3's "Do not ask it to implement the whole v3 plan yet" is preserved
by this plan's session-sized work items.

------------------------------------------------------------------------

# 13. Acceptance checklist mapping (v3 §8 → this repository)

  -------------------------------------------------------------------------------
  v3 minimum-acceptance item    Status / how it is verified
  ----------------------------- -------------------------------------------------
  Supported digital source      E1.2 + E1.3; `question-import-selftest` + browser
  normalized and                smoke
  teacher-reviewed              

  Invalid questions cannot      E1.1 validation + E1.4 assertion test (only
  reach generation              `approved` items enter)

  Multiple sets deterministic   `exam-generation-selftest` (same seed → identical
  and reproducible              output **+ golden-file hash**; §5.9)

  Every set's printed questions E1.4 validation pass (**option text** at each
  and answer key match          printed position) + E1.6 render→fill→decode→score
                                round-trip **with mutation checks proving the net
                                fails when the mapping is corrupted**

  Copy distribution totals      `exam-package-selftest` manifest arithmetic
  exactly to entered count      incl. **remainder rule (31/3 → 11/10/10), spares
                                separated, interleaved handout order**
                                (per-student pre-fill = P4.2, later)

  Package contains all promised `exam-package-selftest` zip-contents == manifest
  files, no phantom outputs     --- **and the package now includes the per-set
                                question papers** (Rev 2 filled Rev 1's omission)

  CSV/XLSX templates and        **DONE** --- `answer-key-template-selftest` +
  imports round-trip            `answer-key-import-selftest` + canonical
                                serializer round-trips

  Import preview before         **DONE** --- verified in `quick-scan-view.js` /
  persistence; errors block     `answer-key-import.js`
  saving                        (`canSave = preview.ok && errors.length === 0`)

  Saved keys viewable/editable  **DONE** --- `answer-key-editor.js` keeps the
  without silently losing       working copy across set switches; discard is
  unsaved edits                 confirmed

  Existing Quick Scan scoring   **DONE** --- `quick-scan-workflow-selftest` +
  and SET/Test ID matching pass key-selection/scoring suites (45 green)
  regression tests              

  Example rows unmistakably     E2.2 after D-05 (EXAMPLE flag + import refusal)
  illustrative, cannot silently 
  contaminate                   

  Unsupported PDF/DOCX/OCR      **DONE for answer keys** (`unsupported-format`
  paths clearly reported        issue + `SUPPORTED_FORMATS`); mirrored for
                                question import in E1.2

  OMR test-kit results labelled **DONE** --- `SCANNING_NOT_YET_VALIDATED` labels
  synthetic evidence, not       in `validate-adm` output; keep the label until
  real-sheet proof              P2.10 passes

  No analytics finding without  E5.1/E5.2 (pending; minimum-N guard +
  data-quality checks and       numerators/denominators)
  evidence counts               

  Release report lists          E1.7 `docs/limitations.md` + the existing honest
  limitations, does not         labelling; final release checklist at the gate
  overstate verification        
  -------------------------------------------------------------------------------

------------------------------------------------------------------------

# 14. Risks and regression protections

  ------------------------------------------------------------------------------------------
  \#          Risk                Likelihood     Impact           Mitigation (binding)
  ----------- ------------------- -------------- ---------------- --------------------------
  R1          **Re-implementing   High if the    Wasted sessions, Section 3 matrix is the
              existing            plan is        duplicate models contract; every E-item
              capability** (the   ignored                         begins with "verified
              v3's core threat,                                   current state"; the
              inverted --- the                                    adoption session fixes the
              repo already has                                    stale board (A4)
              more than the v3                                    
              assumes)                                            

  R2          Terminology         Medium         Wrong work done  Namespace rule (Section
              collision (v3-Phase                                 0.3); D-070 records it
              2 vs programme                                      
              Phase 2)                                            

  R3          Scoring /           Low if         Invalidates the  **Red-lines: `scoring.js`
              key-selection /     red-lines hold whole verified   (`scoreResult`,
              scan regression                    pipeline         `markForIncorrect`),
                                                                  `key-selection.js`,
                                                                  `scan-decoder.js`,
                                                                  `adm-reader.js`,
                                                                  `answer-key-csv.js` column
                                                                  schema, and the `keySets`
                                                                  persistence shape are NOT
                                                                  modified by any E-item.**
                                                                  E-items produce canonical
                                                                  keys through existing
                                                                  `createKeySet`/`saveKey`
                                                                  and consume analytics
                                                                  read-only. Suites count
                                                                  only grows (protocol rule
                                                                  8)

  R4          Sheet-column remap  **Low by       Keys that score  Structural fix: answers
              error (shuffled     construction   right in tests   stored as `optionId`s and
              options/positions   (Rev 2)**      and mis-grade    printed letters
              vs positional OMR                  real sheets      **derived** (nothing to
              columns)                                            transpose);
                                                                  `answerSheetColumn`
                                                                  derived from printed
                                                                  position by **one**
                                                                  function; E1.6 round-trip
                                                                  is the net, **and a
                                                                  mutation check proves the
                                                                  net catches a deliberately
                                                                  broken mapping**

  R5          Tag taxonomy        Medium if      Permanent bad    D-04 hard gate before any
              conflict (ten       rushed         data contract    tag field; additive
              fields vs reduced                                   migrations make later
              set) forced into                                    widening cheap
              storage                                             

  R6          Example rows        Low once built Teacher trust    EXAMPLE flag + import
              contaminating live                                  refusal (E2.2); selftest
              data                                                case

  R7          Package bloat /     Medium         v3 §3.2          Manifest == zip contents
              phantom outputs                    violation ("no   assertion; only genuinely
                                                 phantom          implemented outputs listed
                                                 outputs")        

  R8          Question-content    Low            Integrity        Scoring-independence
              creep into scoring                                  selftest (Section 8
              (tags/weights                                       invariant); difficultyTag
              silently affecting                                  vs computed difficulty
              marks)                                              kept separate by name and
                                                                  module

  R9          Seed leakage to     Medium if      Exam compromise  E1.5 folder split is
              students (the       packaging is                    binding: `student/`
              algorithm ships     careless                        carries opaque set labels
              with the app ---                                    only; a selftest asserts
              seed + source                                       no seed material under
              reconstructs every                                  `student/`; D-09 settled
              key)                                                by construction (Rev 2)

  R10         Stale generation    Medium         Papers that no   Rev-bump + `sourceVersion`
              silently reused                    longer match the hash marks generations
              after bank edits,                  bank;            **stale** (warned in UI);
              or re-rendered                     irreproducible   unknown `algorithmVersion`
              under an unknown                   re-downloads     is **refused**, never
              algorithm version                                   silently re-rendered;
                                                                  re-download renders from
                                                                  the immutable snapshot
                                                                  (Rev 2, §5.4 #5)
  ------------------------------------------------------------------------------------------

**Every session additionally obeys the repository's own discipline
(PROGRESS §2 / v3 §7):** smallest coherent change, tests with the
change, distinguish checks run vs not run, never claim browser
verification without running it, list exact changed files, stop at the
item boundary, never commit or push without authorization.

------------------------------------------------------------------------

# Appendix A --- Known UX debt register (external audit, third-round status)

Findings from the two external UX audit rounds (reports held outside the
repository). Current verified status at `3523dcc`:

  ------------------------------------------------------------------------------
  ID                  Finding             Third-round status
  ------------------- ------------------- --------------------------------------
  N-01                Exam-detail back    **Fixed** (`e6291701`;
                      link                `backLink('/exams')` verified +
                      self-referenced     regression test)

  C-03                Topnav overflow on  **Fixed** (`e6291701` media query +
                      narrow screens      Session 42 log)

  C-16                Downloads without   **Fixed** (`download.js`
                      appendChild abort   deferred-revoke helper, adopted
                      in Firefox          app-wide)

  C-05                Answer-key edits    **Fixed** (`answer-key-editor.js`
                      lost on set         working-copy pattern, Session 44)
                      switching           

  N-03                "Download HTML      **Withdrawn** --- `delivery-html.js`
                      Card" claimed but   with
                      symbol absent       `buildResultHTMLCard`/`toCardResult`
                                          verified present (P4.3 done
                                          2026-12-07); the earlier search hit a
                                          stale index

  N-02 / C-08         Sheets status text  Not re-verified this round ---
                      reflects selected   re-check `sheets-view.js` before
                      (not rendered)      filing
                      layout; ADM 2-up    
                      silent downgrade    

  C-04                Quick Scan session  Not re-verified --- re-check against
                      results not         the P2.9 sessions model
                      persisted to a      
                      results list        

  C-06                Exam-key grid (7    Not re-verified --- re-check
                      children / 6        `exam-key-view.js`
                      columns)            

  C-07                "Copies" control    Not re-verified
                      decorative          

  C-09                Scan gate chips     Not re-verified
                      never update        

  C-11                Black/empty video   Not re-verified
                      box before camera   
                      start               

  C-12                Technical review    Not re-verified
                      reasons shown raw   
                      to teachers         

  C-14                Settings: three     Not re-verified
                      different save      
                      behaviours          

  C-15                CSV without BOM     Likely fixed (template/serializer
                                          paths write BOM); verify the specific
                                          export path if it recurs
  ------------------------------------------------------------------------------

**Recommendation:** commit this register into the repository
(e.g. `docs/ux-debt.md`) during adoption, then verify each "not
re-verified" row against current code before converting it into a work
item --- the same verify-first rule the v3 roadmap applies to feature
claims. This also closes the Session 42 gap where findings were
dismissed as "unverifiable" purely because the artifact lived outside
the repo.

# Appendix B --- Evidence index

**Commits (onlinezubair2/zedu, main):** `ca772df` initial; `3b2eb9f` P1
audit fixes; `98fd645` student CSV import; `c6422a6` gitignore;
`c566648d` delivery-html; `e6291701` topnav/back-link; `3ed3dc21`
fixture/lint; `3523dcc` v3-Phase 2 answer-key workflow (HEAD at
verification).

**Files read and cited this round:** `PROGRESS.md`; `DECISIONS.md`
(D-001...D-067, D-069); `package.json`; `package/README.md` (js-aruco2);
`src/services/` --- `answer-key-import.js`, `answer-key-template.js`,
`answer-key-editor.js` (component), `download.js`, `delivery-html.js`,
`scoring.js`, `item-analytics.js`; `src/views/` ---
`quick-scan-view.js`, `exams/exam-detail-view.js`,
`exams/exam-form-view.js`; directory inventories of `src/`,
`src/services/`, `src/views/`, `src/views/exams/`.

**Commands standing behind status claims:** `npm test` (45 suites),
`npm run check` (90 modules), `npm run lint`, `npm run build`,
`npm run validate-adm`, `npm run check-sheet-print`,
`npm run check-licenses`, `npm run corpus-gate` (owner). All results as
recorded in `PROGRESS.md` §6 (2026-12-09) --- command results come from
the human per protocol rule 9 / D-030.

**Key symbols verified in source:** `ANSWER_KEY_COLUMNS` (8 columns),
`extractAnswerKey` / `assembleSets` / `validateSets` / `buildAiPrompt`,
`buildAnswerKeyTemplateCsv/Xlsx` + `TEMPLATE_STARTER_ROWS`,
`createAnswerKeyEditor`, `downloadBlob`, `scoreResult` /
`markForIncorrect` / `DEFAULT_NEGATIVE_MARK` (0.25) / `numericMatch`,
`computeItemStats`, `createBatchKeyContext`, `buildResultHTMLCard` /
`toCardResult`, `backLink('/exams')`. **Key absence verified:** no
`shuffle` implementation anywhere under `src/`. **Rev 2 additions:**
`canvasToSheetPdf` constructs jsPDF without pinned creation date/ID;
`validateResult` requires `setId` with no key-version pin;
`EvalBeeClone` at `version: 3` with `STORES`/`MIGRATIONS` runner.

# Appendix C --- Owner review traceability (Rev 2)

Every point from the owner's second review round, and where it landed in
this document. Nothing was dropped; where a point changed the design
(not just added detail), the section says so explicitly.

  -----------------------------------------------------------------------
  \#                    Review point              Landed in
  --------------------- ------------------------- -----------------------
  1                     Stable option identity:   §5.1 schema; §5.4 #4;
                        `optionId` per option,    R4 rewritten
                        answer stored as          
                        optionId(s), printed      
                        letter derived per set    
                        --- removes the           
                        "transposed blindly"      
                        class by construction     

  2                     Per-question shuffle      §5.1 (`shuffle` field);
                        policy: pinned "all/none  §5.2 (detection); §5.3
                        of the above"-class       (visible chips); §5.4
                        options, fixed TRUE/FALSE #2
                        order,                    
                        passage/cross-reference   
                        groups,                   
                        shuffle-within-section    
                        default, import-time      
                        detection as warnings,    
                        visible in review         

  3                     Strip typed labels on     §5.2 (typed-label
                        import ("A) Paris" → "B.  stripping)
                        A) Paris" after shuffle), 
                        show what was stripped in 
                        preview                   

  4                     Freeze generation inputs: §5.4 #5; §5.1 (`rev`);
                        resolved set maps +       §5.9 (golden file); §13
                        content                   reproducibility row
                        snapshot/immutable hash   
                        in the record;            
                        `sourceVersion` = hash of 
                        canonical serialization   
                        sorted by `itemId`;       
                        refuse unknown            
                        `algorithmVersion`;       
                        golden-file test;         
                        approved-edit bumps `rev` 
                        and marks generations     
                        stale                     

  5                     Independent, order-proof  §5.4 #1--#3
                        shuffle: per-set seed     
                        from master seed + set    
                        index; separate           
                        question/option streams;  
                        Fisher--Yates only; sort  
                        inputs by `itemId`        
                        (IndexedDB order not a    
                        contract)                 

  6                     Byte-stable re-download:  §5.5 (byte-stable
                        pin jsPDF creation date + re-download; verified
                        document ID, constant zip `sheet-pdf.js` has no
                        entry mtimes, sorted      pin today)
                        entries, fixed            
                        compression level; fall   
                        back to content-hash      
                        assertions if raw bytes   
                        prove fragile             

  7                     Seed out of               §5.5 (folder split);
                        student-facing files;     §11 D-09 row; R9
                        opaque set label on       
                        student papers; settles   
                        D-09's visibility         
                        question                  

  8                     Package has no question   §5.5 (package
                        paper: add per-set        contents); §13 package
                        printable paper (HTML +   row
                        print CSS + `dir="auto"`  
                        for non-Latin/RTL),       
                        teacher-only key with     
                        option text, `student/` + 
                        `teacher-only/` split     
                        with README               

  G1                    `answerSheetColumn`       §5.4 #4
                        derived from printed      
                        position by one function, 
                        never carried per item    

  G2                    Set similarity: minimum   §5.4 #6
                        inter-set difference;     
                        same-letter run cap;      
                        letter-distribution skew  
                        bound; deterministic      
                        retries with attempt      
                        count recorded            

  G3                    Cross-set invariants:     §5.4 #7
                        same `itemId` multiset;   
                        total and per-section     
                        marks equal across sets   
                        and equal to `maxMarks`   

  G4                    Early limits check at     §5.4 #8
                        generation start:         
                        question count vs         
                        template cap, option      
                        count vs sheet bubbles    

  G5                    Dry run then commit:      §5.4 #9
                        in-memory generation,     
                        set-comparison view,      
                        single-transaction        
                        persistence, never        
                        partial                   

  G6                    Regeneration: new         §5.4 #10
                        generation record each    
                        time; block/warn when     
                        replacing keys with       
                        scored results            

  G7                    Copy distribution:        §5.5 (copy
                        remainder rule documented distribution); §13 copy
                        (31 students / 3 sets →   row
                        11/10/10), spares         
                        separate from entered     
                        count, interleaved        
                        handout order             

  I1                    Stable IDs: pre-numbered  §5.2 (stable IDs)
                        ID column in the          
                        template, match on it at  
                        re-import; never          
                        hash-derived              

  I2                    Column mapping shown for  §5.2 (mapping
                        confirmation, not aliased confirmation)
                        silently                  

  I3                    Option columns one per    §5.2 (option columns)
                        option (A--E, variable    
                        count); type inferred     
                        from option count ---     
                        stronger evidence than    
                        the answer letter         

  I4                    E2.1 inference confirmed  §6.1
                        once per file ("all 50    
                        rows look like 4-option   
                        MCQ"), not one warning    
                        per row                   

  I5                    Spreadsheet quirks:       §5.2 (quirk tests +
                        boolean TRUE/FALSE cells, export safety)
                        raw-text numbers not      
                        floats, merged/hidden     
                        sheets, CRLF/BOM/encoding 
                        variants, non-Latin + RTL 
                        round trips,              
                        formula-injection         
                        prefixing on export       

  I6                    Validation: duplicate     §5.2 (validation
                        option text = error;      matrix); §5.1 rules
                        blank option = error;     
                        answer pointing at        
                        missing option = error;   
                        duplicate stems =         
                        warning; figure           
                        references = warning      

  I7                    Re-import duplicates      §5.2 (preview bullet)
                        resolved per item with    
                        old-vs-new diff, not one  
                        blanket                   
                        replace/keep/cancel       

  I8                    Review UI: bulk "accept   §5.3
                        all clean", filter by     
                        issues, progress counter, 
                        undo for reject, approve  
                        blocked while errors      
                        exist, preview rendered   
                        as it will print          

  T1                    Property-style sweep over §5.9; §5.4 tests
                        many seeds/sizes/type     
                        mixes, incl. 1 question,  
                        2 options, everything     
                        pinned                    

  T2                    Mutation check:           §5.6; §5.9
                        deliberately break the    
                        column mapping in a test, 
                        prove E1.6 catches it     

  T3                    E1.6 asserts correct      §5.6; §5.4 #12
                        option **text** at each   
                        printed position, not     
                        just letters              

  T4                    E2.2 uses a second        §6.2
                        EXAMPLE signal            
                        (`EXAMPLE-` ID prefix)    
                        beyond the column, since  
                        the column can be deleted 

  X1                    E1.2's preview says       §5.2 (preview bullet);
                        counts "per set" but      inconsistency #1
                        questions have no sets    
                        yet → per section and     
                        type                      

  X2                    E1.2 relies on E2.1's     §5.2 (self-contained
                        inference rule yet E2.1   rule); §6.1 re-scope;
                        is scheduled seventh →    inconsistency #2
                        pull the inference rule   
                        forward into E1.2         

  X3                    Migration v4 only         §5.1; §5.4 #5; §14 R10;
                        mentions a `questions`    inconsistency #3
                        store → re-download needs 
                        a `generations` store     
                        (record, set maps,        
                        snapshot), included in    
                        the backup round-trip     
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# Appendix E --- Rev 3 repository-specific clarifications

These clarifications are additive and intended to prevent implementation
errors:

1.  **No `saveKey()` symbol was found** in the verified
    `App`/`EvalBeeClone` integration. Existing names are
    `App.createAnswerKey()` and `EvalBeeClone.createKeySet()`. The
    atomic generated-exam persistence method must be new and explicitly
    named.
2.  **`App.updateAnswerKeysForExam()` is not suitable for generation
    commit.** It deletes and recreates keys sequentially and does not
    include a generation record in the same transaction.
3.  **Multi-store transaction callback:** `withTransaction()` in
    `src/db/idb.js` accepts an array of store names and passes the
    transaction as the callback's second argument. Use
    `tx.objectStore('keySets')` and `tx.objectStore('generations')`.
    Keep `Database._write()` single-store semantics unchanged.
4.  **Routes are exact pathnames.** Add `/exams/import` and
    `/exams/review` as route keys; pass `id` in the query string. Do not
    add route keys containing query strings.
5.  **Question type vocabulary already exists.** Import from
    `src/utils/types.js` (`BUILTIN_QUESTION_TYPES`,
    `validateQuestionType`, `isChoiceQuestion`) instead of defining a
    second list.
6.  **Backup inclusion is store-definition driven.** `Database.dump()`
    and `restore()` iterate `db.def.stores`; adding the new stores to
    `EvalBeeClone.STORES` is the primary integration point. Add explicit
    backup tests.
7.  **Current view conventions:** exam views extend `View`, use
    `this.ctx.query`, `this.app`, and `this.createElement()`. Keep
    IndexedDB access out of views.
8.  **The source proposal's shuffle enum needs a precise three-state
    definition.** Rev 3 defines `free`, `pinned`, and `none` so semantic
    pins are not conflated with type-fixed order.
9.  **Atomic transaction callbacks must not await unrelated asynchronous
    operations.** Prepare all values before the transaction and queue
    all writes synchronously.
10. **Question import and answer-key import are different pipelines.**
    E1.2 implements question-source inference. E2.1 implements the
    residual inference in the existing answer-key importer. Do not merge
    the schemas.
11. **Existing scoring, scan, sheet geometry, QR, and `keySets`
    contracts are red-lines.** If the new design appears to require
    changing one, stop and ask for an owner decision.
12. **Repository verification is a snapshot, not a permanent
    guarantee.** HEAD was confirmed as
    `3523dcc45f13913ebafd65314864dfdd69815bb8` at preparation. Every
    local implementation step must re-verify its own current base.
