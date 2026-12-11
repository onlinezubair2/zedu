// EvalBeeRecords database (P0.2). Secondary store: teacher, sessions, subjects,
// templates, classes, students, enrolments. Holds idempotent cross-database
// links keyed by a deterministic id so a reconcile pass can complete or remove
// them without double-writing (D-023).
//
// Frozen template definitions (P2.1): the templates table is the single source
// of truth for sheet geometry. Once a template row exists it is immutable; any
// layout change creates a new id (D-026).  Standard presets EVB-S25 through
// EVB-S200 are seeded at first open via `seedFrozenTemplates`.

import { Database } from './migration-runner.js';
import { getAllPresets } from '../services/standard-sheets.js';

export const STORES = [
  { name: 'teacher', keyPath: 'id' },
  { name: 'sessions', keyPath: 'id' },
  { name: 'subjects', keyPath: 'id', indexes: [{ name: 'bySemester', keyPath: 'semesterNumber' }] },
  { name: 'templates', keyPath: 'id' },
  { name: 'classes', keyPath: 'id' },
  { name: 'students', keyPath: 'id', indexes: [{ name: 'byClass', keyPath: 'classId' }] },
  { name: 'enrolments', keyPath: 'id', indexes: [{ name: 'byStudent', keyPath: 'studentId' }] },
  { name: 'links', keyPath: 'id' },
  // Teacher/academic context (v3). Stable ids, additive only.
  { name: 'institutions', keyPath: 'id' },
  {
    name: 'teachingAssignments',
    keyPath: 'id',
    indexes: [
      { name: 'byInstitution', keyPath: 'institutionId' },
      { name: 'byTeacher', keyPath: 'teacherId' },
      // v4 (Rev4 I0.1): generic account identity + course/class scoping.
      { name: 'byUser', keyPath: 'userId' },
      { name: 'bySubject', keyPath: 'subjectId' },
      { name: 'byClass', keyPath: 'classId' },
    ],
  },
  // Multi-user institution model (Rev4 I0.1). Additive: the legacy `teacher`
  // store remains the single primary-teacher profile and is never removed.
  { name: 'users', keyPath: 'id' },
  {
    name: 'institutionMemberships',
    keyPath: 'id',
    indexes: [
      { name: 'byInstitution', keyPath: 'institutionId' },
      { name: 'byUser', keyPath: 'userId' },
      { name: 'byInstitutionUser', keyPath: ['institutionId', 'userId'] },
      { name: 'byRole', keyPath: 'role' },
    ],
  },
  // Syllabus management (Rev4 S1). A syllabus identifies the class/course
  // scope; versions store the immutable structure. Additive only.
  {
    name: 'syllabi',
    keyPath: 'id',
    indexes: [
      { name: 'byInstitution', keyPath: 'institutionId' },
      { name: 'bySubject', keyPath: 'subjectId' },
      { name: 'byClass', keyPath: 'classId' },
    ],
  },
  {
    name: 'syllabusVersions',
    keyPath: 'id',
    indexes: [
      { name: 'bySyllabus', keyPath: 'syllabusId' },
      { name: 'byStatus', keyPath: 'status' },
    ],
  },
];

export const MIGRATIONS = [
  {
    to: 1,
    name: 'initial',
    upgrade() {},
  },
  {
    // Store creation happens in STORES; frozen-template rows are seeded after
    // open (seedFrozenTemplates), not inside onupgradeneeded — that handler is
    // synchronous and cannot await IDB writes.
    to: 2,
    name: 'add-templates-store',
    upgrade() {},
  },
  {
  // v3 (teacher/academic integration): additive only. Adds the institutions
  // and teachingAssignments stores (created by applyStores before migrations
  // run); existing stores and records are untouched.
  to: 3,
  name: 'add-teacher-academic-stores',
  upgrade() {},
  },
  {
    // v4 (Rev4 I0.1 multi-user + institution schema): additive only. Adds the
    // `users` and `institutionMemberships` stores and the new course/class/user
    // indexes on `teachingAssignments` (stores and indexes are created by
    // applyStores before migrations run). The legacy `teacher` store and every
    // existing record are untouched; `teacherId` remains readable on old
    // assignments.
    to: 4,
    name: 'multi-user-institution-schema',
    upgrade() {},
  },
  {
    // v5 (Rev4 S1 syllabus management): additive only. Adds the `syllabi` and
    // `syllabusVersions` stores (created by applyStores). Existing stores and
    // records are untouched.
    to: 5,
    name: 'syllabus-management',
    upgrade() {},
  },
  {
    // v6 (student import: optional fields). Additive, non-destructive. New
    // optional Student fields (section/firstName/lastName/gender/fatherName/
    // fatherWhatsapp/guardianEmail) are value-side only. We cursor-walk the
    // `students` store and give existing rows null defaults for the new fields
    // (no data is lost; the key is unchanged). A cursor keeps memory flat for
    // large stores. Runs synchronously inside the upgrade transaction.
    to: 6,
    name: 'student-optional-fields',
    upgrade(env) {
      const tx = env && env.tx;
      if (!tx || !tx.objectStoreNames || !tx.objectStoreNames.contains('students')) return;
      const store = tx.objectStore('students');
      const OPTIONAL_FIELDS = [
        'section', 'firstName', 'lastName', 'gender',
        'fatherName', 'fatherWhatsapp', 'guardianEmail',
      ];
      const request = store.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        const record = cursor.value;
        let changed = false;
        for (const field of OPTIONAL_FIELDS) {
          if (record[field] === undefined) { record[field] = null; changed = true; }
        }
        if (changed) cursor.update(record);
        cursor.continue();
      };
    },
  },
];

// Syllabus version lifecycle (Rev4 §5.2/§5.3). Published versions are
// immutable: an edit creates a new version rather than mutating a live one.
export const SYLLABUS_STATUSES = ['draft', 'published', 'superseded'];

// Role identifiers (Rev4 §3.1). Permission identifiers, not display labels.
export const ROLES = ['teacher', 'hod', 'principal'];

// User account status (Rev4 §4.2).
export const USER_STATUSES = ['active', 'invited', 'suspended'];

// Membership status (Rev4 §4.3).
export const MEMBERSHIP_STATUSES = ['active', 'invited', 'suspended'];

// The legacy single primary teacher maps to this stable user identity during
// the I0.1 migration (Rev4 §4.4 "teacher-primary maps to a migrated user
// record or an explicitly documented legacy user identity").
export const LEGACY_PRIMARY_USER_ID = 'teacher-primary';

// Deterministic link id so upserts are idempotent (D-023).
export function linkId({ cloneId, kind }) {
  return `link:${kind}:${cloneId}`;
}

// Lower-case, trim, collapse whitespace — shared by institution search keys.
export function normalizeName(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

// Status-tracked enrolment lifecycle (P0.5). The current status is the source
// of truth; updating it transitions the enrolment forward.
export const ENROLMENT_STATUSES = ['enrolled', 'completed', 'graduated', 'suspended', 'dropped'];

// Frozen template definitions (P2.1). These rows are the single source of
// truth for sheet geometry. They are immutable once seeded - any layout
// change creates a new id (D-026).
export function buildFrozenTemplates() {
  // getAllPresets() returns an object keyed by preset id; iterate its values.
  const presets = Object.values(getAllPresets());
  return presets.map((p) => ({
    id: p.templateId,
    name: p.name ?? p.id,
    layout: p.layout,
    questionsPerSheet: p.questionCount,
    columnsPerSheet: p.layout?.columns ?? 10,
    numberOfDigitBlocks: p.numeric?.blockCount ?? 0,
    supportsTwoUp: Boolean(p.print?.['2-up']?.enabled),
    frozen: true,
  }));
}

// Seed immutable template rows after the DB is open. Accepts an EvalBeeRecords
// instance (or any object exposing async get/put on the 'templates' store) —
// it is called from openEvalBeeRecords(), never from onupgradeneeded.
export async function seedFrozenTemplates(store) {
  const templates = buildFrozenTemplates();
  for (const tpl of templates) {
    const existing = await store.get('templates', tpl.id);
    if (!existing) {
      await store.put('templates', tpl);
    }
  }
}

export class EvalBeeRecords extends Database {
  constructor() {
    super({ name: 'EvalBeeRecords', version: 6, stores: STORES, migrations: MIGRATIONS });
  }

  async putTeacher(teacher) {
    const existing = await this.get('teacher', teacher.id ?? 'teacher-primary');
    const record = {
      id: teacher.id ?? 'teacher-primary',
      ...teacher,
      // Preserve creation time across profile edits.
      createdAt: teacher.createdAt ?? existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      schemaVersion: 4,
    };
    return this._write('teacher', (store) => store.put(record));
  }

  getTeacher(id = 'teacher-primary') {
    return this._read('teacher', (store) => store.get(id));
  }

  async getTeachers() {
    return this._read('teacher', (store) => store.getAll());
  }

  // --- Institutions (v3) --------------------------------------------------
  async putInstitution(institution) {
    const id = institution.id || `inst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const existing = await this.get('institutions', id);
    const record = {
      ...institution,
      id,
      name: String(institution.name ?? existing?.name ?? '').trim(),
      normalizedName: normalizeName(institution.name ?? existing?.name ?? ''),
      verificationStatus: institution.verificationStatus ?? 'unverified',
      provenance: institution.provenance ?? 'teacher_supplied',
      active: institution.active ?? true,
      externalIdentifiers: institution.externalIdentifiers ?? existing?.externalIdentifiers ?? {},
      createdAt: institution.createdAt ?? existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      schemaVersion: 4,
    };
    await this._write('institutions', (store) => store.put(record));
    return record;
  }

  getInstitution(id) {
    return this._read('institutions', (store) => store.get(id));
  }

  getInstitutions() {
    return this._read('institutions', (store) => store.getAll());
  }

  async removeInstitution(id) {
    await this._write('institutions', (store) => store.delete(id));
  }

  // --- Users (Rev4 I0.1 multi-user registry) ------------------------------
  // A general account registry, distinct from the legacy single `teacher`
  // profile. Never store passwords here: authentication credentials belong to
  // a trusted provider (Rev4 §4.2).
  async putUser(user) {
    const id = user.id || `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const existing = await this.get('users', id);
    const record = {
      ...user,
      id,
      email: String(user.email ?? existing?.email ?? '').trim(),
      displayName: String(user.displayName ?? existing?.displayName ?? '').trim(),
      status: USER_STATUSES.includes(user.status) ? user.status : (existing?.status ?? 'active'),
      authProvider: user.authProvider ?? existing?.authProvider ?? 'local',
      authSubject: user.authSubject ?? existing?.authSubject ?? null,
      createdAt: user.createdAt ?? existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      schemaVersion: 4,
    };
    await this._write('users', (store) => store.put(record));
    return record;
  }

  getUser(id) {
    return this._read('users', (store) => store.get(id));
  }

  getUsers() {
    return this._read('users', (store) => store.getAll());
  }

  async removeUser(id) {
    await this._write('users', (store) => store.delete(id));
  }

  // --- Institution memberships (Rev4 I0.1 roles) --------------------------
  // One record per (institution, user) pairing. A user may belong to more than
  // one institution; the active institution is a session/workspace choice, not
  // a property of the user (Rev4 §4.3).
  async putInstitutionMembership(membership) {
    const id = membership.id
      || `member-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    if (!membership.institutionId) {
      throw new Error('institution membership requires institutionId');
    }
    if (!membership.userId) {
      throw new Error('institution membership requires userId');
    }
    const existing = await this.get('institutionMemberships', id);
    const record = {
      ...membership,
      id,
      role: ROLES.includes(membership.role) ? membership.role : (existing?.role ?? 'teacher'),
      status: MEMBERSHIP_STATUSES.includes(membership.status)
        ? membership.status
        : (existing?.status ?? 'active'),
      permissions: membership.permissions ?? existing?.permissions ?? [],
      joinedAt: membership.joinedAt ?? existing?.joinedAt ?? Date.now(),
      createdAt: membership.createdAt ?? existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      schemaVersion: 4,
    };
    await this._write('institutionMemberships', (store) => store.put(record));
    return record;
  }

  getInstitutionMembership(id) {
    return this._read('institutionMemberships', (store) => store.get(id));
  }

  getInstitutionMemberships() {
    return this._read('institutionMemberships', (store) => store.getAll());
  }

  getMembershipsByInstitution(institutionId) {
    return this._read('institutionMemberships', (store) =>
      store.index('byInstitution').getAll(institutionId));
  }

  getMembershipsByUser(userId) {
    return this._read('institutionMemberships', (store) =>
      store.index('byUser').getAll(userId));
  }

  getMembershipsByRole(role) {
    return this._read('institutionMemberships', (store) =>
      store.index('byRole').getAll(role));
  }

  // The single (institution, user) membership, if any (Rev4 §4.3
  // byInstitutionUser index).
  getMembershipForUserInInstitution(institutionId, userId) {
    return this._read('institutionMemberships', (store) =>
      store.index('byInstitutionUser').get([institutionId, userId]));
  }

  async removeInstitutionMembership(id) {
    await this._write('institutionMemberships', (store) => store.delete(id));
  }

  // --- Teaching assignments (v3) ------------------------------------------
  async putTeachingAssignment(assignment) {
    const id = assignment.id || `assign-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    if (!assignment.institutionId) {
      throw new Error('teaching assignment requires institutionId');
    }
    const existing = await this.get('teachingAssignments', id);
    const record = {
      ...assignment,
      id,
      teacherId: assignment.teacherId ?? existing?.teacherId ?? 'teacher-primary',
      // Rev4 I0.1: generic account identity. Falls back to the legacy
      // teacherId so pre-v4 assignments keep resolving without a rewrite.
      userId: assignment.userId ?? existing?.userId
        ?? assignment.teacherId ?? existing?.teacherId ?? LEGACY_PRIMARY_USER_ID,
      subjectId: assignment.subjectId ?? existing?.subjectId ?? null,
      classId: assignment.classId ?? existing?.classId ?? null,
      assignedByUserId: assignment.assignedByUserId ?? existing?.assignedByUserId ?? null,
      effectiveFrom: assignment.effectiveFrom ?? existing?.effectiveFrom ?? null,
      effectiveTo: assignment.effectiveTo ?? existing?.effectiveTo ?? null,
      label: String(assignment.label ?? existing?.label ?? '').trim(),
      role: assignment.role ?? existing?.role ?? 'teacher',
      active: assignment.active ?? existing?.active ?? true,
      academicContext: assignment.academicContext ?? existing?.academicContext ?? {},
      provenance: assignment.provenance ?? existing?.provenance ?? 'teacher_supplied',
      createdAt: assignment.createdAt ?? existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      schemaVersion: 4,
    };
    await this._write('teachingAssignments', (store) => store.put(record));
    return record;
  }

  getTeachingAssignment(id) {
    return this._read('teachingAssignments', (store) => store.get(id));
  }

  getTeachingAssignments() {
    return this._read('teachingAssignments', (store) => store.getAll());
  }

  getAssignmentsByInstitution(institutionId) {
    return this._read('teachingAssignments', (store) =>
      store.index('byInstitution').getAll(institutionId));
  }

  getAssignmentsByTeacher(teacherId = 'teacher-primary') {
    return this._read('teachingAssignments', (store) =>
      store.index('byTeacher').getAll(teacherId));
  }

  // Rev4 I0.1 index accessors (generic account + course/class scoping).
  getAssignmentsByUser(userId) {
    return this._read('teachingAssignments', (store) =>
      store.index('byUser').getAll(userId));
  }

  getAssignmentsBySubject(subjectId) {
    return this._read('teachingAssignments', (store) =>
      store.index('bySubject').getAll(subjectId));
  }

  getAssignmentsByClass(classId) {
    return this._read('teachingAssignments', (store) =>
      store.index('byClass').getAll(classId));
  }

  async removeTeachingAssignment(id) {
    await this._write('teachingAssignments', (store) => store.delete(id));
  }

  // --- Syllabus management (Rev4 S1) --------------------------------------
  // One `syllabus` record per (institution, class, subject) scope; each
  // `syllabusVersion` stores an immutable structure. Publishing sets a version
  // to 'published' and supersedes the previous published version without
  // mutating it.
  async putSyllabus(syllabus) {
    const id = syllabus.id
      || `syl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    if (!syllabus.institutionId) {
      throw new Error('syllabus requires institutionId');
    }
    if (!syllabus.subjectId) {
      throw new Error('syllabus requires subjectId');
    }
    const existing = await this.get('syllabi', id);
    const record = {
      ...syllabus,
      id,
      classId: syllabus.classId ?? existing?.classId ?? null,
      title: String(syllabus.title ?? existing?.title ?? '').trim(),
      createdAt: syllabus.createdAt ?? existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      schemaVersion: 5,
    };
    await this._write('syllabi', (store) => store.put(record));
    return record;
  }

  getSyllabus(id) {
    return this._read('syllabi', (store) => store.get(id));
  }

  getSyllabi() {
    return this._read('syllabi', (store) => store.getAll());
  }

  getSyllabiByInstitution(institutionId) {
    return this._read('syllabi', (store) =>
      store.index('byInstitution').getAll(institutionId));
  }

  getSyllabiBySubject(subjectId) {
    return this._read('syllabi', (store) =>
      store.index('bySubject').getAll(subjectId));
  }

  getSyllabiByClass(classId) {
    return this._read('syllabi', (store) =>
      store.index('byClass').getAll(classId));
  }

  async removeSyllabus(id) {
    // Remove the scope record only; versions are retained as history.
    await this._write('syllabi', (store) => store.delete(id));
  }

  // Create a new (draft) syllabus version. Never overwrites a published
  // version; versionNumber auto-increments per syllabus.
  async putSyllabusVersion(version) {
    if (!version.syllabusId) {
      throw new Error('syllabusVersion requires syllabusId');
    }
    const existingVersions = await this.getSyllabusVersionsBySyllabus(version.syllabusId);
    const maxNumber = existingVersions.reduce((m, v) => Math.max(m, Number(v.versionNumber) || 0), 0);
    const id = version.id || `sylv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const existing = existingVersions.find((v) => v.id === id);
    // Immutability: a published version cannot be edited in place. Callers must
    // create a new version instead (Rev4 §5.3).
    if (existing && existing.status === 'published') {
      const err = new Error('cannot edit a published syllabus version');
      err.name = 'SyllabusImmutableError';
      throw err;
    }
    const record = {
      ...version,
      id,
      versionNumber: version.versionNumber ?? (existing?.versionNumber ?? maxNumber + 1),
      status: SYLLABUS_STATUSES.includes(version.status) ? version.status : 'draft',
      units: Array.isArray(version.units) ? version.units : (existing?.units ?? []),
      createdByUserId: version.createdByUserId ?? existing?.createdByUserId ?? null,
      createdAt: version.createdAt ?? existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      schemaVersion: 5,
    };
    await this._write('syllabusVersions', (store) => store.put(record));
    return record;
  }

  getSyllabusVersion(id) {
    return this._read('syllabusVersions', (store) => store.get(id));
  }

  getSyllabusVersions() {
    return this._read('syllabusVersions', (store) => store.getAll());
  }

  getSyllabusVersionsBySyllabus(syllabusId) {
    return this._read('syllabusVersions', (store) =>
      store.index('bySyllabus').getAll(syllabusId));
  }

  getSyllabusVersionsByStatus(status) {
    return this._read('syllabusVersions', (store) =>
      store.index('byStatus').getAll(status));
  }

  // Publish a version: mark it published and supersede the syllabus's previous
  // published version(s) without mutating their structure.
  async publishSyllabusVersion(versionId) {
    const version = await this.getSyllabusVersion(versionId);
    if (!version) throw new Error(`syllabusVersion not found: ${versionId}`);
    const siblings = await this.getSyllabusVersionsBySyllabus(version.syllabusId);
    await this._write('syllabusVersions', (store) => {
      for (const s of siblings) {
        if (s.id !== versionId && s.status === 'published') {
          store.put({ ...s, status: 'superseded', supersededAt: Date.now() });
        }
      }
      store.put({
        ...version,
        status: 'published',
        publishedAt: version.publishedAt ?? Date.now(),
        updatedAt: Date.now(),
      });
    });
    return this.getSyllabusVersion(versionId);
  }

  async removeSyllabusVersion(id) {
    const version = await this.getSyllabusVersion(id);
    if (version && version.status === 'published') {
      const err = new Error('cannot remove a published syllabus version');
      err.name = 'SyllabusImmutableError';
      throw err;
    }
    await this._write('syllabusVersions', (store) => store.delete(id));
  }

  async putStudent(student) {
    if (!student.id) student.id = `student-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    return this._write('students', (store) => store.put(student));
  }

  // Bulk insert a batch of students in one transaction (Task 10). Idempotent on
  // roll (the record key), so re-importing the same rows overwrites in place
  // rather than duplicating (D-034). All rows commit together or the import
  // fails atomically. `classId` is a fallback for any record missing its own
  // classId; each record's own classId takes precedence.
  async putStudents(classId, students) {
    return this._write('students', async (store) => {
      for (const student of (students ?? [])) {
        store.put({
          ...student,
          classId: String(student.classId ?? classId),
        });
      }
    });
  }

  async putEnrolment(enrolment) {
    const stored = { ...enrolment };
    stored.id = stored.id ?? `enrolment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    stored.status = stored.status ?? ENROLMENT_STATUSES[0];
    await this._write('enrolments', (store) => store.put(stored));
    return stored;
  }

  // Bulk-upsert enrolments in one transaction. Idempotent on `id`; callers pass
  // deterministic ids so a re-run reconciles in place.
  async putEnrolments(enrolments) {
    return this._write('enrolments', async (store) => {
      for (const enrolment of (enrolments ?? [])) {
        const stored = { ...enrolment };
        stored.id = stored.id ?? `enrolment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        stored.status = stored.status ?? ENROLMENT_STATUSES[0];
        store.put(stored);
      }
    });
  }

  getEnrolment(id) {
    return this._read('enrolments', (store) => store.get(id));
  }

  getEnrolments() {
    return this._read('enrolments', (store) => store.getAll());
  }

  putSession(session) {
    const stored = {
      id: session.id ?? session.number,
      ...session,
      cycleLabel: session.cycleLabel ?? null,
    };
    return this._write('sessions', (store) => store.put(stored));
  }

  getSession(id) {
    return this._read('sessions', (store) => store.get(id));
  }

  getSessions() {
    return this._read('sessions', (store) => store.getAll());
  }

  putSubject(subject) {
    const stored = {
      id: subject.id ?? subject.code,
      ...subject,
      semesterNumber: subject.semesterNumber ?? subject.semester ?? null,
    };
    return this._write('subjects', (store) => store.put(stored));
  }

  getSubject(code) {
    return this._read('subjects', (store) => store.get(code));
  }

  getSubjects() {
    return this._read('subjects', (store) => store.getAll());
  }

  getSubjectsBySemester(semesterNumber) {
    return this._read('subjects', (store) => store.index('bySemester').getAll(semesterNumber));
  }

  async putClass(klass) {
    const stored = {
      id: klass.id ?? `class-${Date.now()}`,
      ...klass,
    };
    await this._write('classes', (store) => store.put(stored));
    return stored;
  }

  getClass(id) {
    return this._read('classes', (store) => store.get(id));
  }

  getClasses() {
    return this._read('classes', (store) => store.getAll());
  }

  getStudent(id) {
    return this._read('students', (store) => store.get(id));
  }

  getStudents() {
    return this._read('students', (store) => store.getAll());
  }

  getStudentsByClass(classId) {
    return this._read('students', (store) => store.index('byClass').getAll(classId));
  }

  // Template CRUD (P2.1 frozen templates, D-026).
  // Frozen templates are immutable once seeded; layout changes create new ids.
  getTemplate(id) {
    return this._read('templates', (store) => store.get(id));
  }

  getTemplates() {
    return this._read('templates', (store) => store.getAll());
  }

  async putTemplate(template) {
    if (template.frozen) {
      throw new Error(`Cannot modify frozen template: ${template.id}`);
    }
    return this._write('templates', async (store) => {
      const existing = await store.get(template.id);
      if (existing && existing.frozen) {
        throw new Error(`Cannot modify frozen template: ${template.id}`);
      }
      return store.put(template);
    });
  }

  async removeTemplate(id) {
    return this._write('templates', async (store) => {
      const existing = await store.get(id);
      if (existing && existing.frozen) {
        throw new Error(`Cannot remove frozen template: ${id}`);
      }
      await store.delete(id);
    });
  }

  // Idempotent link upsert (D-023). Same (cloneId, kind) re-identifies the link
  // and overwrites in place instead of creating a duplicate.
  async upsertLink({ cloneId, kind, targetId }) {
    const id = linkId({ cloneId, kind });
    const link = { id, cloneId, kind, targetId, createdAt: Date.now() };
    await this._write('links', (store) => store.put(link));
    return link;
  }

  async removeLink({ cloneId, kind }) {
    return this._write('links', (store) => store.delete(linkId({ cloneId, kind })));
  }

  async getLink({ cloneId, kind }) {
    return this._read('links', (store) => store.get(linkId({ cloneId, kind })));
  }

  getLinks() {
    return this._read('links', (store) => store.getAll());
  }

  async reconcile({ cloneId, kind, targetId }) {
    const existing = await this.getLink({ cloneId, kind });
    if (existing) return existing;
    return this.upsertLink({ cloneId, kind, targetId });
  }
}

export async function openEvalBeeRecords() {
  const db = await new EvalBeeRecords().open();
  // Seed immutable template rows after open (idempotent; skips existing rows).
  await seedFrozenTemplates(db);
  // Rev4 I0.1: map the legacy teacher-primary profile to a stable user record
  // once, non-destructively (the teacher store is retained for compatibility).
  await migrateLegacyPrimaryUser(db);
  return db;
}

// Idempotently create the `users` record that represents the legacy single
// primary teacher. Never overwrites an existing user row and never removes the
// legacy `teacher` record (Rev4 §4.4).
export async function migrateLegacyPrimaryUser(store) {
  const legacy = await store.get('teacher', LEGACY_PRIMARY_USER_ID);
  if (!legacy) return null;
  const existing = await store.get('users', LEGACY_PRIMARY_USER_ID);
  if (existing) return existing;
  const now = Date.now();
  return store.put('users', {
    id: LEGACY_PRIMARY_USER_ID,
    email: String(legacy.email ?? '').trim(),
    displayName: String(legacy.displayName ?? legacy.name ?? '').trim(),
    status: 'active',
    authProvider: 'local',
    authSubject: null,
    legacyTeacher: true,
    createdAt: legacy.createdAt ?? now,
    updatedAt: now,
    schemaVersion: 4,
  });
}
