# 04 — Institutional Boundaries and Isolation

## Class isolation (verified)

Fixture: two classes, two exams, one result each.

- Class A results page shows only the Class A student.
- Class B results page shows only the Class B student.
- JSON export for Class A contains exactly one row with roll `001001`.
- Class-scoped reports do not mix the unrelated class in the tested fixture.

## Multi-institution analysis

1. **Single-institution?** Practically yes.
2. **Reliable institution identifier?** Data records include institution ids and teacher assignments; not all academic records carry or enforce an institution scope.
3. **Separate institution records?** Data model has `institutions`, users, memberships and assignments, but there is no demonstrated tenant boundary.
4. **Multiple institutions coexist?** Institution rows can exist, but no switching/partitioned workspace.
5. **Institution switching?** Not implemented.
6. **Institution-specific reports/settings?** Not implemented as an institutional workspace.
7. **Architectural change required?** Yes for genuine multi-institution isolation, selection, reporting and permissions.

Do not equate separate classes with separate institutions. Authorization helpers explicitly state they are UI/service enforcement only, not a security boundary.

**Institutional separation conclusion: NOT IMPLEMENTED; single-institution local product.**
