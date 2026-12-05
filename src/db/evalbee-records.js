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
];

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
    super({ name: 'EvalBeeRecords', version: 3, stores: STORES, migrations: MIGRATIONS });
  }

  async putTeacher(teacher) {
    const existing = await this.get('teacher', teacher.id ?? 'teacher-primary');
    const record = {
      id: teacher.id ?? 'teacher-primary',
      ...teacher,
      // Preserve creation time across profile edits.
      createdAt: teacher.createdAt ?? existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      schemaVersion: 3,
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
      schemaVersion: 3,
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
      teacherId: assignment.teacherId ?? 'teacher-primary',
      label: String(assignment.label ?? existing?.label ?? '').trim(),
      role: assignment.role ?? existing?.role ?? 'teacher',
      active: assignment.active ?? existing?.active ?? true,
      academicContext: assignment.academicContext ?? existing?.academicContext ?? {},
      provenance: assignment.provenance ?? existing?.provenance ?? 'teacher_supplied',
      createdAt: assignment.createdAt ?? existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      schemaVersion: 3,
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

  async removeTeachingAssignment(id) {
    await this._write('teachingAssignments', (store) => store.delete(id));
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
    return this._write('links', async (store) => {
      const existing = await store.get(linkId({ cloneId, kind }));
      if (existing) store.delete(existing.key);
    });
  }

  async getLink({ cloneId, kind }) {
    return this._read('links', (store) => store.get(linkId({ cloneId, kind })));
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
  return db;
}
