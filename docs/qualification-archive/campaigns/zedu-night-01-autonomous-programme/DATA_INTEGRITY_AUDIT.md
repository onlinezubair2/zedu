# Data Integrity Audit

## Databases

### EvalBeeClone v5

Stores: settings, classes, exams, keySets, results, sheetImages, reviewCrops, examTypes, questions, generations, generatedArtifacts.

Key relationships: exams→classes, keySets→exams, results→exams and unique roll+exam, sheetImages→results, reviewCrops→review items, questions→exams, generations/artifacts→exams.

### EvalBeeRecords v6

Stores: teacher, sessions, subjects, templates, classes, students, enrolments, links, institutions, teachingAssignments, users, institutionMemberships, syllabi, syllabusVersions.

Key relationships: students→classes, enrolments→students, teachingAssignments→institutions/teachers/subjects/classes/users, syllabi→institutions/subjects/classes, syllabusVersions→syllabi.

## Findings

1. **Restore merge defect (fixed).** `Database.restore()` previously wrote backup rows without clearing the destination, so a restore into a non-empty database could retain stale records. It now supports `{replace:true}`, used by import and rollback. Regression test confirms stale rows are removed.
2. **Validation before mutation.** `importBackup` validates tables, duplicate keys and declared references before writing. Existing tests cover dangling references, duplicate ids and malformed tables.
3. **Rollback snapshot.** Import snapshots both databases before mutation and restores snapshots on failure.
4. **Migration safety.** Both DBs use additive migrations and index reconciliation; no destructive migration was added. Existing student migration and schema-drift tests pass.

## Limitations

- Live browser user databases were not opened or mutated by this programme.
- Large-scale backup/restore and interrupted-write testing against real browser storage remains a future qualification step.
- A backup manifest/checksum field is not added; backup validation is structural, not byte-checksum based.
