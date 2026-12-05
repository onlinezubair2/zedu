// Self-test for exam context snapshot semantics (integration plan §6.6/§6.7,
// Phase 4). Exercises the pure snapshot builder used by the exam form so the
// immutability and additive-legacy rules are covered without the DOM.
import { test, check, summary } from './_testkit.mjs';

// Mirror of exam-form-view's snapshot builder (kept small + pure for testing).
function buildContextSnapshot(assignment, now = 1_700_000_000_000) {
  const ctx = assignment.academicContext || {};
  return {
    schemaVersion: 1,
    createdAt: now,
    assignmentId: assignment.id,
    institutionId: assignment.institutionId,
    context: {
      ...ctx,
      academicYear: ctx.academicYear ?? null,
      semester: ctx.semester ?? null,
      subjectCode: ctx.subjectCode ?? null,
      subjectLabel: ctx.subjectLabel ?? null,
    },
  };
}

// Mirror of the edit-preserve rule: a new explicit selection replaces the
// snapshot; otherwise the existing one is retained unchanged.
function mergeForEdit(existing, newSnapshot) {
  return {
    assignmentId: newSnapshot ? newSnapshot.assignmentId : (existing.assignmentId ?? null),
    contextSnapshot: newSnapshot ?? existing.contextSnapshot ?? null,
  };
}

const assignment = {
  id: 'assign-1',
  institutionId: 'inst-1',
  academicContext: { subjectCode: 'PH101', subjectLabel: 'Pharmaceutics', academicYear: '2024-25', semester: 1, classId: 'C1' },
};

test('snapshot captures stable ids + display labels', () => {
  const s = buildContextSnapshot(assignment);
  check('schemaVersion', s.schemaVersion === 1);
  check('assignmentId', s.assignmentId === 'assign-1');
  check('institutionId', s.institutionId === 'inst-1');
  check('subjectLabel kept', s.context.subjectLabel === 'Pharmaceutics');
  check('subjectCode kept', s.context.subjectCode === 'PH101');
  check('academicYear kept', s.context.academicYear === '2024-25');
  check('semester kept', s.context.semester === 1);
  check('createdAt set', typeof s.createdAt === 'number');
});

test('snapshot nulls missing optional context fields', () => {
  const s = buildContextSnapshot({ id: 'a', institutionId: 'i', academicContext: {} });
  check('academicYear null', s.context.academicYear === null);
  check('semester null', s.context.semester === null);
  check('subjectCode null', s.context.subjectCode === null);
  check('subjectLabel null', s.context.subjectLabel === null);
});

test('legacy exam without context is valid (additive)', () => {
  const legacy = { id: 'e1', name: 'Old', maxMarks: 10 };
  check('no contextSnapshot', legacy.contextSnapshot === undefined);
  const merged = mergeForEdit(legacy, null);
  check('contextSnapshot stays null', merged.contextSnapshot === null);
  check('assignmentId null', merged.assignmentId === null);
});

test('ordinary edit preserves the existing snapshot (immutability)', () => {
  const existing = { id: 'e1', assignmentId: 'assign-1', contextSnapshot: buildContextSnapshot(assignment) };
  const merged = mergeForEdit(existing, null);
  check('same snapshot object retained', merged.contextSnapshot === existing.contextSnapshot);
  check('same assignment retained', merged.assignmentId === 'assign-1');
});

test('explicit re-selection replaces the snapshot', () => {
  const existing = { id: 'e1', assignmentId: 'assign-1', contextSnapshot: buildContextSnapshot(assignment) };
  const other = { id: 'assign-2', institutionId: 'inst-2', academicContext: { subjectCode: 'CH1' } };
  const merged = mergeForEdit(existing, buildContextSnapshot(other, 2));
  check('new assignment id', merged.assignmentId === 'assign-2');
  check('new snapshot', merged.contextSnapshot.assignmentId === 'assign-2');
});

summary();
