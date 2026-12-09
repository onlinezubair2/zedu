// src/services/authorization.js
// Pure role/permission helpers for the Rev4 institution model (I0.2).
//
// IMPORTANT (D-070, local-only restricted release): these helpers enforce data
// partitioning in the application service and UI layers ONLY. They are NOT a
// security boundary. A user with access to the browser profile can inspect or
// modify local IndexedDB, so this module never claims secure multi-user or
// cross-institution isolation. A server/API must implement equivalent rules to
// make them enforceable (Rev4 §2, §3.4).
//
// Everything here is pure and dependency-free: it takes plain objects in and
// returns booleans, so it is unit-testable without DOM or IndexedDB.
//
// Input shapes
// ------------
//   user (a "user context") = {
//     userId,
//     memberships: [{ institutionId, userId, role, status }],
//     assignments: [{ institutionId, userId, subjectId, classId, active }],
//   }
//   role identifiers: 'teacher' | 'hod' | 'principal' (Rev4 §3.1)
//   membership.status: 'active' | 'invited' | 'suspended'

export const AUTHZ_ROLES = ['teacher', 'hod', 'principal'];

// Roles that are scoped to the whole institution (see the Rev4 §3.2 matrix):
// HOD and principal can view all institution courses/records and work in
// unassigned courses.
export const INSTITUTION_WIDE_ROLES = ['hod', 'principal'];

function isActiveMembership(m) {
  return Boolean(m) && m.status === 'active';
}

function membershipsOf(user) {
  return Array.isArray(user?.memberships) ? user.memberships : [];
}

function assignmentsOf(user) {
  return Array.isArray(user?.assignments) ? user.assignments : [];
}

/**
 * The active membership for (user, institution), or null.
 * @param {{userId?:string, memberships?:object[]}|object} user
 * @param {string} institutionId
 */
export function getActiveMembership(user, institutionId) {
  if (!institutionId) return null;
  return membershipsOf(user)
    .find((m) => m.institutionId === institutionId && isActiveMembership(m)) ?? null;
}

/** Is the user an active member of the institution (any role)? */
export function canViewInstitution(user, institutionId) {
  return getActiveMembership(user, institutionId) !== null;
}

/**
 * Can the user manage the institution itself (identity/logo/users)? Rev4 §3.2
 * grants this to principal (HOD only by granted admin policy — represented by
 * an explicit membership permission). Local-only: UI/service enforcement only.
 */
export function canManageInstitution(user, institutionId) {
  const m = getActiveMembership(user, institutionId);
  if (!m) return false;
  if (m.role === 'principal') return true;
  return Array.isArray(m.permissions) && m.permissions.includes('manage-institution');
}

/** Does the user hold an institution-wide role (HOD/principal) there? */
export function hasInstitutionWideRole(user, institutionId) {
  const m = getActiveMembership(user, institutionId);
  return Boolean(m) && INSTITUTION_WIDE_ROLES.includes(m.role);
}

/**
 * Can the user view the record? A record is visible when:
 *  - the user holds an institution-wide role in the record's institution, OR
 *  - the user is the owner/creator of a private record, OR
 *  - the record is course-scoped and the user has an active assignment to it.
 * @param {object} user
 * @param {{institutionId?:string, ownerUserId?:string, createdByUserId?:string,
 *          subjectId?:string, classId?:string}} record
 */
export function canViewRecord(user, record) {
  if (!record) return false;
  const { institutionId } = record;
  if (!institutionId) return false;
  if (!canViewInstitution(user, institutionId)) return false;
  if (hasInstitutionWideRole(user, institutionId)) return true;
  if (record.ownerUserId && record.ownerUserId === user?.userId) return true;
  if (record.createdByUserId && record.createdByUserId === user?.userId) return true;
  // Course-scoped shared record (e.g. institution syllabus): assignment grants view.
  if (record.subjectId || record.classId) {
    return canAccessCourse(user, institutionId, record.subjectId, record.classId);
  }
  return false;
}

/**
 * Can the user edit the record? Private records: only the owner/creator.
 * Institution-shared course records: owner/creator, an HOD/principal, or an
 * assigned teacher when the institution policy allows it.
 */
export function canEditRecord(user, record) {
  if (!record) return false;
  const { institutionId } = record;
  if (!institutionId) return false;
  const m = getActiveMembership(user, institutionId);
  if (!m) return false;
  if (m.role === 'principal') return true;
  if (m.role === 'hod') return true;
  // Teacher: own record, or assigned course when permitted.
  if (record.ownerUserId && record.ownerUserId === user?.userId) return true;
  if (record.createdByUserId && record.createdByUserId === user?.userId) return true;
  if (record.permissions && Array.isArray(m.permissions)
      && record.permissions.includes('shared-teacher-edit')
      && Array.isArray(record.permissions) && record.permissions.includes('shared-teacher-edit')) {
    return canAccessCourse(user, institutionId, record.subjectId, record.classId);
  }
  return false;
}

/**
 * Does an active assignment grant the user access to this course/class? HOD and
 * principal bypass the assignment check (institution-wide). A teacher needs an
 * active assignment matching subjectId (and classId when supplied).
 * @param {object} user
 * @param {string} institutionId
 * @param {string|null} [subjectId]
 * @param {string|null} [classId]
 */
export function canAccessCourse(user, institutionId, subjectId, classId) {
  const m = getActiveMembership(user, institutionId);
  if (!m) return false;
  if (INSTITUTION_WIDE_ROLES.includes(m.role)) return true;
  const userId = user?.userId ?? m.userId;
  return assignmentsOf(user).some((a) =>
    a && a.active !== false
    && a.institutionId === institutionId
    && (a.userId === userId || (a.teacherId && a.teacherId === userId))
    && (!subjectId || a.subjectId === subjectId)
    && (!classId || a.classId === classId));
}

/**
 * Can the user add/edit the syllabus for this course/class? Teachers only with
 * an active assignment AND (by default) institution policy permitting it;
 * HOD/principal always. Local-only: enforced in service/UI.
 * @param {object} user
 * @param {string} institutionId
 * @param {string|null} subjectId
 * @param {string|null} classId
 * @param {{allowTeacherSyllabus?:boolean}} [opts]
 */
export function canManageSyllabus(user, institutionId, subjectId, classId, opts = {}) {
  const m = getActiveMembership(user, institutionId);
  if (!m) return false;
  if (INSTITUTION_WIDE_ROLES.includes(m.role)) return true;
  const allowTeacher = opts.allowTeacherSyllabus ?? true;
  if (!allowTeacher) return false;
  return canAccessCourse(user, institutionId, subjectId, classId);
}

/**
 * Can the user generate a paper for this course/class? Same rule as working in
 * a course: HOD/principal anywhere in the institution; teacher only when
 * assigned (Rev4 §3.2 "Generate a paper for assigned course").
 */
export function canGenerateForCourse(user, institutionId, subjectId, classId) {
  return canAccessCourse(user, institutionId, subjectId, classId);
}

/**
 * Build a user context object from raw records (memberships + assignments) so
 * callers can pass a single object to the helpers above. Pure lookup; the
 * caller supplies the already-loaded rows.
 * @param {string} userId
 * @param {object[]} memberships
 * @param {object[]} assignments
 */
export function buildUserContext(userId, memberships = [], assignments = []) {
  return {
    userId,
    memberships: memberships.filter((m) => m && m.userId === userId),
    assignments: assignments.filter((a) => a
      && (a.userId === userId || a.teacherId === userId)),
  };
}

export default {
  AUTHZ_ROLES,
  INSTITUTION_WIDE_ROLES,
  getActiveMembership,
  canViewInstitution,
  canManageInstitution,
  hasInstitutionWideRole,
  canViewRecord,
  canEditRecord,
  canAccessCourse,
  canManageSyllabus,
  canGenerateForCourse,
  buildUserContext,
};
