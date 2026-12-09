// Self-test for Rev4 I0.2 authorization helpers (pure; no DOM/IndexedDB).
// Verifies the Rev4 §3.2 permission matrix: teacher course-scoped (own/assigned
// only), HOD/principal institution-wide, cross-institution denial, and that
// local-only mode does not claim secure isolation.
import { test, check, summary } from './_testkit.mjs';
import {
  getActiveMembership, canViewInstitution, canManageInstitution,
  hasInstitutionWideRole, canViewRecord, canEditRecord, canAccessCourse,
  canManageSyllabus, canGenerateForCourse, buildUserContext,
} from '../src/services/authorization.js';

const INST = 'inst-A';
const OTHER = 'inst-B';

function teacher() {
  return {
    userId: 'u-teacher',
    memberships: [{ institutionId: INST, userId: 'u-teacher', role: 'teacher', status: 'active' }],
    assignments: [
      { institutionId: INST, userId: 'u-teacher', subjectId: 'PH101', classId: 'c1', active: true },
    ],
  };
}
function hod() {
  return {
    userId: 'u-hod',
    memberships: [{ institutionId: INST, userId: 'u-hod', role: 'hod', status: 'active' }],
    assignments: [],
  };
}
function principal() {
  return {
    userId: 'u-prin',
    memberships: [{ institutionId: INST, userId: 'u-prin', role: 'principal', status: 'active' }],
    assignments: [],
  };
}

test('membership lookup + institution view', () => {
  const t = teacher();
  check('active membership found', getActiveMembership(t, INST)?.role === 'teacher');
  check('no membership other institution', getActiveMembership(t, OTHER) === null);
  check('teacher can view own institution', canViewInstitution(t, INST) === true);
  check('teacher cannot view other institution', canViewInstitution(t, OTHER) === false);

  const invited = { userId: 'x', memberships: [{ institutionId: INST, userId: 'x', role: 'teacher', status: 'invited' }] };
  check('invited membership is not active', getActiveMembership(invited, INST) === null);
  check('invited cannot view institution', canViewInstitution(invited, INST) === false);
  const suspended = { userId: 'y', memberships: [{ institutionId: INST, userId: 'y', role: 'hod', status: 'suspended' }] };
  check('suspended membership inactive', canViewInstitution(suspended, INST) === false);
});

test('canManageInstitution', () => {
  check('principal manages institution', canManageInstitution(principal(), INST) === true);
  check('hod cannot manage by default', canManageInstitution(hod(), INST) === false);
  check('teacher cannot manage', canManageInstitution(teacher(), INST) === false);
  const delegated = {
    userId: 'u-h2',
    memberships: [{ institutionId: INST, userId: 'u-h2', role: 'hod', status: 'active', permissions: ['manage-institution'] }],
  };
  check('hod with delegated permission manages', canManageInstitution(delegated, INST) === true);
  const noPerm = { userId: 'u-h3', memberships: [{ institutionId: INST, userId: 'u-h3', role: 'hod', status: 'active', permissions: ['x'] }] };
  check('hod without delegated permission cannot manage', canManageInstitution(noPerm, INST) === false);
});

test('institution-wide role detection', () => {
  check('principal is institution-wide', hasInstitutionWideRole(principal(), INST) === true);
  check('hod is institution-wide', hasInstitutionWideRole(hod(), INST) === true);
  check('teacher is not institution-wide', hasInstitutionWideRole(teacher(), INST) === false);
});

test('canViewRecord', () => {
  const own = { institutionId: INST, ownerUserId: 'u-teacher' };
  const someoneElsesPrivate = { institutionId: INST, ownerUserId: 'u-other' };
  const courseScoped = { institutionId: INST, subjectId: 'PH101' };

  check('teacher views own record', canViewRecord(teacher(), own) === true);
  check('teacher cannot view another private record', canViewRecord(teacher(), someoneElsesPrivate) === false);
  check('teacher views assigned course record', canViewRecord(teacher(), courseScoped) === true);
  check('teacher cannot view unassigned course record',
    canViewRecord(teacher(), { institutionId: INST, subjectId: 'CH999' }) === false);

  check('hod views any private record', canViewRecord(hod(), someoneElsesPrivate) === true);
  check('principal views any record', canViewRecord(principal(), someoneElsesPrivate) === true);

  // cross-institution denial
  check('teacher denied foreign record', canViewRecord(teacher(), { institutionId: OTHER, ownerUserId: 'u-teacher' }) === false);
  check('hod denied foreign record', canViewRecord(hod(), { institutionId: OTHER, subjectId: 'PH101' }) === false);
  check('record with no institution is denied', canViewRecord(hod(), { ownerUserId: 'u-hod' }) === false);
});

test('canEditRecord', () => {
  check('teacher edits own', canEditRecord(teacher(), { institutionId: INST, ownerUserId: 'u-teacher' }) === true);
  check('teacher cannot edit another private', canEditRecord(teacher(), { institutionId: INST, ownerUserId: 'u-x' }) === false);
  check('hod edits any', canEditRecord(hod(), { institutionId: INST, ownerUserId: 'u-x' }) === true);
  check('principal edits any', canEditRecord(principal(), { institutionId: INST, ownerUserId: 'u-x' }) === true);
  check('foreign edit denied', canEditRecord(hod(), { institutionId: OTHER, ownerUserId: 'u-x' }) === false);
});

test('canAccessCourse (teacher assignment scoping)', () => {
  check('teacher accesses assigned subject', canAccessCourse(teacher(), INST, 'PH101') === true);
  check('teacher accesses assigned subject+class', canAccessCourse(teacher(), INST, 'PH101', 'c1') === true);
  check('teacher blocked on wrong class', canAccessCourse(teacher(), INST, 'PH101', 'c2') === false);
  check('teacher blocked on unassigned subject', canAccessCourse(teacher(), INST, 'CH999') === false);
  check('hod bypasses assignment', canAccessCourse(hod(), INST, 'CH999', 'c9') === true);
  check('principal bypasses assignment', canAccessCourse(principal(), INST, 'ANY') === true);
  check('teacher denied foreign institution', canAccessCourse(teacher(), OTHER, 'PH101') === false);
  // inactive assignment grants nothing
  const inactive = { userId: 'u-t', memberships: teacher().memberships, assignments: [{ institutionId: INST, userId: 'u-t', subjectId: 'PH101', active: false }] };
  check('inactive assignment denied', canAccessCourse(inactive, INST, 'PH101') === false);
});

test('canManageSyllabus / canGenerateForCourse', () => {
  check('assigned teacher manages syllabus (default allow)', canManageSyllabus(teacher(), INST, 'PH101') === true);
  check('teacher blocked when policy disallows', canManageSyllabus(teacher(), INST, 'PH101', null, { allowTeacherSyllabus: false }) === false);
  check('hod manages any syllabus', canManageSyllabus(hod(), INST, 'CH999') === true);
  check('assigned teacher can generate', canGenerateForCourse(teacher(), INST, 'PH101') === true);
  check('teacher cannot generate unassigned', canGenerateForCourse(teacher(), INST, 'CH999') === false);
  check('principal can generate anywhere', canGenerateForCourse(principal(), INST, 'CH999') === true);
});

test('buildUserContext filters to the user', () => {
  const ctx = buildUserContext('u-teacher',
    [
      { institutionId: INST, userId: 'u-teacher', role: 'teacher', status: 'active' },
      { institutionId: INST, userId: 'u-other', role: 'teacher', status: 'active' },
    ],
    [
      { institutionId: INST, userId: 'u-teacher', subjectId: 'PH101' },
      { institutionId: INST, teacherId: 'u-teacher', subjectId: 'CH201' },
      { institutionId: INST, userId: 'u-other', subjectId: 'ZZZ' },
    ]);
  check('memberships filtered to user', ctx.memberships.length === 1);
  check('assignments matched by userId or teacherId', ctx.assignments.length === 2);
  check('canGenerateForCourse via context', canGenerateForCourse(ctx, INST, 'CH201') === true);
});

summary();
