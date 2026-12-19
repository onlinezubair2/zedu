# Night 03 Class, Student and Enrolment Workflow

## Tested through UI

- Created `Class 9-A Morning` and `Class 10-B Evening` via `/register/classes`.
- Imported 10 students per class through `/register/import?classId=…`.
- Verified class-detail roster counts: 10 and 10.
- Verified leading-zero roll preservation (`000101`, `000210`, etc.).
- Verified accented and punctuation-bearing names render.
- Verified reload persistence by reopening class detail.

## Defect repaired

`src/views/register/import-view.js` stored `this._knownClassIds = null` while defining `_knownClassIds()` on the prototype. The property shadowed the method, so every import failed with `this._knownClassIds is not a function`. Renamed the cache to `_classIdCache`. The real UI import then completed and persisted 20 students.

## Not tested

- Duplicate class creation/validation.
- Class editing and reassignment.
- Duplicate student identifier confirmation UI.
- Student edit dialog (no dedicated edit form found in tested path).
- Enrolment status changes and duplicate-enrolment prevention through a fully populated UI.
- Student removal/deactivation.
- Wrong-class association negative case.

## Classification

`PARTIAL PASS`: class creation, student import, leading-zero identity, roster relationships and reload persistence are demonstrated. Broader edit/duplicate/enrolment negative cases remain open.