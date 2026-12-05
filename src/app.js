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
import catalogue from './data/pharmd_courses_by_semester.json';

export const DEFAULT_SETTINGS = {
  locale: 'en',
  theme: 'light',
  gradeBands: DEFAULT_GRADE_BANDS,
  marking: { correct: 4, wrong: -1, unanswered: 0 },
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
        negative: set.negative || false,
        negativeValue: set.negativeValue ?? null,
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

  deleteResult(id) {
    return this.store.deleteResult(id);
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
    const saved = await this.store.createResult(result);
    this.bus.emit('result:created', { result });
    return saved;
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
