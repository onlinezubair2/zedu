// src/app.js
// Application controller for EvalBee Clone (P0.4).
//
// Responsibilities:
//   - Owns the single source of truth (settings) and exposes mutations that
//     persist via the store and announce via the event bus (plan/03 §3.4).
//   - Wires the router and UI host together in createApp().
//   - Centralises storage helpers (storageAlert / requestStoragePersistence) so
//     views never touch the database directly.
//
// Convention: views never write to IndexedDB; they call updateSettings(),
// which persists and emits 'settings:changed'.

import { EventEmitter } from './utils/event-emitter.js';
import { Router } from './utils/router.js';
import { UIHost } from './ui/ui-host.js';
import { setLocale } from './utils/i18n.js';
import { t } from './utils/i18n.js';
import { ROUTES } from './routes/index.js';
import { openEvalBeeClone } from './db/evalbee-clone.js';
import { openEvalBeeRecords, ENROLMENT_STATUSES } from './db/evalbee-records.js';
import { seedDefaultCatalogue } from './db/seed.js';
import { canonicalRoll } from './db/roll.js';
import { DEFAULT_GRADE_BANDS } from './utils/types.js';
import { normaliseSetNumber, normaliseTestId } from './utils/exam-metadata.js';
import { buildUserContext, canGenerateForCourse } from './services/authorization.js';
import {
  executeQuickScanPromotion,
  planQuickScanPromotion,
} from './services/quick-scan-promotion.js';
import { reconcileResultAttachments } from './services/result-attachments.js';
import { ensureIqraPharmDSeeded } from './services/iqra-pharmd-seed.js';
import catalogue from './data/pharmd_courses_by_semester.json';

export const DEFAULT_SETTINGS = {
  locale: 'en',
  theme: 'light',
  gradeBands: DEFAULT_GRADE_BANDS,
  marking: { correct: 4, wrong: -1, unanswered: 0 },
  deliveryRelay: { enabled: false, endpoint: '', token: '' },
};

export class App {
  constructor({ store, settings, bus }) {
    this.store = store;
    this.settings = { ...DEFAULT_SETTINGS, ...(settings ?? {}) };
    this.bus = bus ?? new EventEmitter();
    this.router = null;
    this.records = null;
    this._applyLocale(this.settings.locale);
  }

  getState() {
    return this.settings;
  }

  async updateSettings(patch) {
    this.settings = { ...this.settings, ...patch };
    await this.store.setSetting('settings', this.settings);
    if (patch.locale) {
      this._applyLocale(patch.locale);
    }
    if (patch.theme) {
      this.ui.setTheme(patch.theme);
    }
    this.bus.emit('settings:changed', { settings: this.settings, patch });
    return this.settings;
  }

  _applyLocale(locale) {
    setLocale(locale);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }

  async requestStoragePersistence() {
    return this.store.requestStoragePersistence();
  }

  async storageAlert() {
    return this.store.storageAlert();
  }

  toast(message, opts) {
    if (this.ui) {
      return this.ui.toast(message, opts);
    }
    return null;
  }

  routeTo(path, opts) {
    if (this.router) {
      return this.router.navigate(path, opts);
    }
    return Promise.resolve(false);
  }

  // Register mutations (P0.5). Views call these instead of writing to the DB.
  // Rolls are canonicalized (6-digit, zero-padded) so they can double as stable
  // keys shared by students and enrolments.
  addStudent({ roll, name, classId }) {
    const rollId = canonicalRoll(roll);
    return this.records.putStudent({
      id: rollId,
      roll: rollId,
      name: String(name).trim(),
      classId: String(classId),
    });
  }

  addClass({ name, semester, section }) {
    return this.records.putClass({ name, semester, section });
  }

  // Bulk-add students to a class (Task 10). The view classifies the CSV itself
  // via classifyStudentsCsv and passes the valid rows; this method persists
  // them in a single transaction.
  importStudents(classId, students) {
    return this.records.putStudents(classId, students);
  }

  addEnrolment({ roll, subjectId, status }) {
    const studentId = canonicalRoll(roll);
    return this.records.putEnrolment({
      studentId,
      subjectId: String(subjectId),
      status: status ?? ENROLMENT_STATUSES[0],
    });
  }

  async updateEnrolmentStatus(roll, subjectId, status) {
    const studentId = canonicalRoll(roll);
    const enrolments = await this.records.getEnrolments();
    const match = enrolments.find(
      (e) => e.studentId === studentId && String(e.subjectId) === String(subjectId),
    );
    const next = status ?? ENROLMENT_STATUSES[0];
    if (!match) {
      return this.records.putEnrolment({
        studentId,
        subjectId: String(subjectId),
        status: next,
      });
    }
    return this.records.putEnrolment({ ...match, status: next });
  }

  // --- Teacher / academic context (Phase 1 of the integration plan) --------
  // Views mutate through these; they never touch EvalBeeRecords directly.
  requireRecords() {
    if (!this.records) throw new Error('Records database is not available');
    return this.records;
  }

  getTeacher() {
    return this.requireRecords().getTeacher('teacher-primary');
  }

  saveTeacher(profile) {
    return this.requireRecords().putTeacher({ ...profile, id: 'teacher-primary' });
  }

  // Read-only register accessors used by export/reporting views.
  getStudents() { return this.requireRecords().getStudents(); }
  getStudent(id) { return this.requireRecords().getStudent(id); }
  getStudentsByClass(classId) { return this.requireRecords().getStudentsByClass(classId); }
  getEnrolments() { return this.requireRecords().getEnrolments(); }
  getClasses() { return this.requireRecords().getClasses(); }
  getClass(id) { return this.requireRecords().getClass(id); }

  saveInstitution(institution) {
    return this.requireRecords().putInstitution(institution);
  }

  getInstitutions() {
    return this.requireRecords().getInstitutions();
  }

  getInstitution(id) {
    return this.requireRecords().getInstitution(id);
  }

  saveTeachingAssignment(assignment) {
    return this.requireRecords().putTeachingAssignment(assignment);
  }

  getTeachingAssignments() {
    return this.requireRecords().getTeachingAssignments();
  }

  getTeachingAssignment(id) {
    return this.requireRecords().getTeachingAssignment(id);
  }

  removeTeachingAssignment(id) {
    return this.requireRecords().removeTeachingAssignment(id);
  }

  // --- Multi-user + institution memberships (Rev4 I0.1) --------------------
  // Account registry and role memberships. Local-only mode (D-070): these are
  // data partitions enforced in the service/UI, not a security boundary.
  saveUser(user) {
    return this.requireRecords().putUser(user);
  }

  getUser(id) {
    return this.requireRecords().getUser(id);
  }

  getUsers() {
    return this.requireRecords().getUsers();
  }

  removeUser(id) {
    return this.requireRecords().removeUser(id);
  }

  saveInstitutionMembership(membership) {
    return this.requireRecords().putInstitutionMembership(membership);
  }

  getInstitutionMemberships() {
    return this.requireRecords().getInstitutionMemberships();
  }

  getMembershipsByInstitution(institutionId) {
    return this.requireRecords().getMembershipsByInstitution(institutionId);
  }

  getMembershipsByUser(userId) {
    return this.requireRecords().getMembershipsByUser(userId);
  }

  getMembershipForUserInInstitution(institutionId, userId) {
    return this.requireRecords().getMembershipForUserInInstitution(institutionId, userId);
  }

  removeInstitutionMembership(id) {
    return this.requireRecords().removeInstitutionMembership(id);
  }

  // --- Syllabus management (Rev4 S1) ---------------------------------------
  saveSyllabus(syllabus) {
    return this.requireRecords().putSyllabus(syllabus);
  }

  getSyllabus(id) {
    return this.requireRecords().getSyllabus(id);
  }

  getSyllabi() {
    return this.requireRecords().getSyllabi();
  }

  getSyllabiBySubject(subjectId) {
    return this.requireRecords().getSyllabiBySubject(subjectId);
  }

  saveSyllabusVersion(version) {
    return this.requireRecords().putSyllabusVersion(version);
  }

  getSyllabusVersion(id) {
    return this.requireRecords().getSyllabusVersion(id);
  }

  getSyllabusVersionsBySyllabus(syllabusId) {
    return this.requireRecords().getSyllabusVersionsBySyllabus(syllabusId);
  }

  publishSyllabusVersion(id) {
    return this.requireRecords().publishSyllabusVersion(id);
  }

  // --- Authorization context (Rev4 I0.2) ------------------------------------
  // Local-only mode (D-070): enforcement here partitions data for usability; it
  // is NOT a security boundary. A server must enforce the same rules (Rev4
  // §3.4). The active user defaults to the legacy primary teacher until a real
  // account/session layer exists.
  getCurrentUserId() {
    return this._currentUserId ?? 'teacher-primary';
  }

  async setCurrentUser(userId) {
    this._currentUserId = userId ?? null;
    return this.getCurrentUserId();
  }

  async buildCurrentUserContext() {
    const records = this.requireRecords();
    const userId = this.getCurrentUserId();
    const [memberships, assignments] = await Promise.all([
      records.getMembershipsByUser(userId),
      records.getAssignmentsByUser(userId),
    ]);
    return buildUserContext(userId, memberships, assignments);
  }

  // Guard a course-scoped action. Returns true or throws a typed error so the
  // caller (service) rejects the operation before persistence.
  async assertCanGenerateForCourse({ institutionId, subjectId, classId }) {
    const ctx = await this.buildCurrentUserContext();
    if (!canGenerateForCourse(ctx, institutionId, subjectId, classId)) {
      const err = new Error('Not authorized to generate for this course');
      err.name = 'AuthorizationError';
      throw err;
    }
    return true;
  }

  // Exam mutations (P1.1). Views call these instead of writing to the DB.
  createExam(exam) {
    return this.store.createExam(exam);
  }

  async getAllExams() {
    return this.store.getAllExams();
  }

  updateExam(exam) {
    return this.store.updateExam(exam);
  }

  deleteExam(id) {
    return this.store.deleteExam(id);
  }

  createAnswerKey(keySet) {
    return this.store.createKeySet(keySet);
  }

  async listAnswerKeys(examId) {
    return this.store.getKeySetsByExam(examId);
  }

  deleteAnswerKey(id) {
    return this.store.deleteKeySet(id);
  }

  async updateAnswerKeysForExam(examId, sets) {
    const existing = await this.store.getKeySetsByExam(examId);
    for (const set of existing) {
      await this.store.deleteKeySet(set.id);
    }
    const created = [];
    for (const set of sets) {
      const keySet = {
        id: set.id || `keyset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        examId,
        set: normaliseSetNumber(set.set) ?? '01',
        testId: normaliseTestId(set.testId),
        questions: set.questions || [],
        createdAt: set.createdAt || Date.now(),
      };
      created.push(await this.store.createKeySet(keySet));
    }
    return created;
  }

  async getAllResults(examId) {
    return this.store.getAllResults(examId);
  }

  getResult(id) {
    return this.store.getResult(id);
  }

  async updateResult(result) {
    const saved = await this.store.updateResult(result);
    this.bus.emit('result:updated', { result: saved });
    return saved;
  }

  deleteResult(id) {
    return this.store.deleteResult(id);
  }

  // Original-sheet evidence (live annotation + PDF reports). The image record
  // is written before recognition and updated with the result/registration.
  saveSheetImage(image) {
    return this.store.putSheetImage(image);
  }

  getSheetImage(id) {
    return this.store.getSheetImage(id);
  }

  getSheetImagesBySheet(sheetId) {
    return this.store.getSheetImagesBySheet(sheetId);
  }

  getSheetImagesByResult(resultId) {
    return this.store.getSheetImagesByResult(resultId);
  }

  deleteSheetImage(id) {
    return this.store.deleteSheetImage(id);
  }

  // Scan / grading mutations (P2.6-P2.9). Views and workers persist graded
  // results only through this method, never the store directly.
  createResult(result) {
    return this.store.createResult(result);
  }

  // Answer-key library accessors (P2.9). The library service operates on the
  // store; views reach it through these thin wrappers.
  getKeySet(id) {
    return this.store.getKeySet(id);
  }

  async getKeySetsByExam(examId) {
    return this.store.getKeySetsByExam(examId);
  }

  // Persist a graded result derived from a scan and emit so the results list
  // and review queue refresh.
  async saveScanResult(result) {
    const created = await this.store.createResult(result);
    // createResult returns the IndexedDB key; callers need the persisted
    // record (id, studentId, attachment state), so read it back explicitly.
    const id = typeof created === 'string' ? created : created?.id;
    if (!id) throw new Error('saveScanResult: createResult did not return a result id');
    const saved = await this.store.getResult(id);
    if (!saved) throw new Error(`saveScanResult: persisted result not found: ${id}`);
    this.bus.emit('result:created', { result: saved });
    return saved;
  }

  // Quick Scan identity preview (P4.5). No writes: the view uses this to offer
  // manual resolution/exclusion before promotion.
  async previewQuickScanPromotion(input = {}) {
    const records = this.requireRecords();
    const students = await records.getStudents();
    return planQuickScanPromotion({
      ...input,
      students,
    });
  }

  // Quick Scan promotion (P4.5). The ordered writes (exam, keys, result pending,
  // idempotent link, done) stay inside this controller; the view only calls it.
  // The session id makes the complete operation resumable.
  async promoteQuickScanSession(input = {}) {
    const records = this.requireRecords();
    const students = await records.getStudents();
    return executeQuickScanPromotion({
      ...input,
      examName: input.examName ?? input.name,
      students,
      createExam: (exam) => this.createExam(exam),
      createAnswerKey: (keySet) => this.createAnswerKey(keySet),
      saveScanResult: (result) => this.saveScanResult(result),
      updateResult: (result) => this.updateResult(result),
      updateExam: (exam) => this.updateExam(exam),
      getAllExams: () => this.store.getAllExams(),
      getAllResults: (examId) => this.store.getAllResults(examId),
      upsertLink: (link) => records.upsertLink(link),
    });
  }

  // D-023 reconcile-on-open. Completes pending links and removes orphan links.
  async reconcileResultAttachments() {
    const records = this.requireRecords();
    return reconcileResultAttachments({
      getAllResults: () => this.store.getAllResults(),
      getLink: (key) => records.getLink(key),
      getStudent: (studentId) => records.getStudent(studentId),
      upsertLink: (link) => records.upsertLink(link),
      updateResult: (result) => this.updateResult(result),
      getLinks: () => records.getLinks(),
      removeLink: (key) => records.removeLink(key),
      getAllExams: () => this.store.getAllExams(),
      updateExam: (exam) => this.updateExam(exam),
    });
  }

  // --- Question bank (Rev4 Q1.1) -------------------------------------------
  createQuestion(question) {
    return this.store.createQuestion(question);
  }

  getQuestion(itemId) {
    return this.store.getQuestion(itemId);
  }

  getQuestionsByExam(examId) {
    return this.store.getQuestionsByExam(examId);
  }

  getQuestionsByStatus(status) {
    return this.store.getQuestionsByStatus(status);
  }

  deleteQuestion(itemId) {
    return this.store.deleteQuestion(itemId);
  }

  // Persist a batch of imported/draft questions as PENDING records (Rev4 Q1.2
  // §7.6: imported questions enter as pending unless the teacher explicitly
  // approves). Validation happens in the service before this is called.
  async importQuestions(examId, questions) {
    const saved = [];
    for (const q of questions ?? []) {
      const record = await this.store.createQuestion({
        ...q,
        examId: q.examId ?? examId ?? null,
        status: q.status ?? 'pending',
      });
      saved.push(record);
    }
    this.bus.emit('questions:imported', { examId, count: saved.length });
    return saved;
  }

  // --- Generated exam (Rev4 G1.4) ------------------------------------------
  saveGeneratedExam(payload) {
    return this.store.saveGeneratedExam(payload);
  }

  getGeneration(generationId) {
    return this.store.getGeneration(generationId);
  }

  getGenerationsByExam(examId) {
    return this.store.getGenerationsByExam(examId);
  }

  getArtifactsByGeneration(generationId) {
    return this.store.getArtifactsByGeneration(generationId);
  }
}

export async function createApp({ root, bus, store }) {
  const db = store ?? await openEvalBeeClone();
  await db.initSettings();
  // Request persistent storage at init (P0.2 acceptance criterion).
  if (typeof navigator !== 'undefined' && navigator.storage) {
    await db.requestStoragePersistence().catch(() => {});
  }
  const settings = await db.getSetting('settings') ?? {};
  const app = new App({ store: db, settings, bus });
  const ui = new UIHost({ root });
  const router = new Router({ root, app, routes: ROUTES });

  app.ui = ui;
  app.router = router;
  // Records DB is opened only in production (no in-memory test store passed).
  // Views mutate registers through app.records; seeding is deferred until the
  // catalogue is available (D-032/D-034).
  app.records = store ? null : await openEvalBeeRecords();
  // Seed the validated Pharm.D. catalogue once. A mismatch throws a named
  // CatalogueError (D-032/D-034); surface it instead of silently seeding a
  // broken catalogue.
  if (!store) {
    try {
      await seedDefaultCatalogue(app.records, catalogue);
    } catch (err) {
      app.toast?.(`Catalogue seed failed: ${err.message}`);
    }
    // Register the owner-supplied Iqra University Pharm.D 3rd-semester cohort
    // once. A deliberate removal is recorded in settings and respected.
    try {
      await ensureIqraPharmDSeeded({ records: app.records, store: db });
    } catch (err) {
      app.toast?.(`Iqra cohort seed failed: ${err.message}`);
    }
  }

  // D-023: finish any attachment left pending by a previous crash.
  if (app.records) {
    try {
      await app.reconcileResultAttachments();
    } catch (err) {
      app.toast?.(`Attachment reconcile failed: ${err.message}`);
    }
  }

  if (typeof document !== 'undefined') {
    document.title = t('app.name');
    app.ui.setTheme(app.settings.theme);
  }

  router.start();
  await router.navigate(location.pathname + location.search, { replace: true });
  return app;
}

export default App;
