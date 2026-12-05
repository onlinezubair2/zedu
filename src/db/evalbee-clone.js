// EvalBeeClone database (P0.2). Authoritative source for results and exams.
// Stores: settings, classes, exams, keySets, results, sheetImages, reviewCrops.
// Enforces roll uniqueness per exam (P0.2), compact reads encoding (D-025), and
// backup-freshness fields (D-023).

import { Database } from './migration-runner.js';
import { DEFAULT_EXAM_TYPES, EXAM_TYPE_CODES } from '../utils/exam-metadata.js';

const MS_PER_DAY = 86400000;
const DAYS_BETWEEN_BACKUP_REMINDER = 7;
const RESULTS_SINCE_BACKUP_THRESHOLD = 25;
const STORAGE_QUOTA_WARNING_THRESHOLD = 0.8;

export const STORES = [
  { name: 'settings', keyPath: 'key' },
  { name: 'classes', keyPath: 'id' },
  {
    name: 'exams',
    keyPath: 'id',
    indexes: [{ name: 'byClass', keyPath: 'classId' }],
  },
  {
    name: 'keySets',
    keyPath: 'id',
    indexes: [{ name: 'byExam', keyPath: 'examId' }],
  },
  {
    name: 'results',
    keyPath: 'id',
    indexes: [
      { name: 'byExam', keyPath: 'examId' },
      { name: 'byStatus', keyPath: 'status' },
      { name: 'byRoll', keyPath: ['rollNumber', 'examId'], unique: true },
    ],
  },
  { name: 'sheetImages', keyPath: 'id', indexes: [{ name: 'bySheet', keyPath: 'sheetId' }] },
  { name: 'reviewCrops', keyPath: 'id', indexes: [{ name: 'byReview', keyPath: 'reviewId' }] },
  // Examination type categories (1-9, teacher-configurable labels). Kept in the
  // data DB so an exam snapshots the label it used at creation.
  { name: 'examTypes', keyPath: 'code' },
];

export const MIGRATIONS = [
  {
    to: 1,
    name: 'initial',
    upgrade() {},
  },
  {
    // v3 (metadata M01): additive only. Adds the examTypes store and seeds the
    // default 1-9 labels. Existing exams/results/keySets are untouched; the new
    // exam/result metadata fields are schemaless (IndexedDB stores objects), so
    // old records keep working and new fields are simply absent on old rows.
    to: 3,
    name: 'exam-metadata-m01',
    upgrade() {
      // The examTypes store is created by applyStores() before migrations run;
      // nothing else structural is needed here. Seeding happens after open (it
      // needs async IDB writes), see seedExamTypes().
    },
  },
];

export class ResultConflictError extends Error {
  constructor({ examId, rollNumber }) {
    super(`Result already exists for exam ${examId} roll ${rollNumber}`);
    this.name = 'ResultConflictError';
    this.examId = examId;
    this.rollNumber = rollNumber;
  }
}

function expandReads(stored) {
  if (!Array.isArray(stored)) return [];
  return stored.flatMap((question) =>
    Object.keys(question.fills ?? {}).map((option) => ({
      questionId: question.questionId,
      option,
      fillRatio: question.fills[option] ?? 0,
      confidence: question.confidences?.[option] ?? 0,
      state: question.states?.[option] ?? 'unmarked',
    })),
  );
}

function compactReads(reads) {
  const byQuestion = new Map();
  for (const mark of reads ?? []) {
    let question = byQuestion.get(mark.questionId);
    if (!question) {
      question = { questionId: mark.questionId, fills: {}, confidences: {}, states: {} };
      byQuestion.set(mark.questionId, question);
    }
    question.fills[mark.option] = mark.fillRatio ?? 0;
    question.confidences[mark.option] = mark.confidence ?? 0;
    question.states[mark.option] = mark.state ?? 'unmarked';
  }
  return [...byQuestion.values()];
}

export class EvalBeeClone extends Database {
  constructor() {
    super({ name: 'EvalBeeClone', version: 3, stores: STORES, migrations: MIGRATIONS });
  }

  // --- Examination types (metadata M01) -----------------------------------

  // Seed the default 1-9 type labels once (idempotent). Called after open.
  async seedExamTypes() {
    const existing = await this._read('examTypes', (store) => store.getAll());
    const have = new Set(existing.map((t) => t.code));
    await this._write('examTypes', async (store) => {
      for (const def of DEFAULT_EXAM_TYPES) {
        if (!have.has(def.code)) {
          store.put({ code: def.code, label: def.label, createdAt: Date.now() });
        }
      }
    });
    return this.getExamTypes();
  }

  async getExamTypes() {
    const rows = await this._read('examTypes', (store) => store.getAll());
    return rows.sort((a, b) => a.code - b.code);
  }

  // Update a type's label. Historical exams keep their own snapshot, so this
  // never rewrites past records.
  async setExamTypeLabel(code, label) {
    const c = Number(code);
    if (!EXAM_TYPE_CODES.includes(c)) throw new Error(`Invalid exam type code: ${code}`);
    const existing = await this._read('examTypes', (store) => store.get(c));
    await this._write('examTypes', (store) => store.put({
      code: c,
      label: String(label),
      createdAt: existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
    }));
    return c;
  }

  // --- Occurrence numbers (never reuse cancelled/deleted) ------------------

  // Return the next free occurrence number for a type: the smallest n in 0..99
  // not already used by ANY exam of that type (including cancelled ones, which
  // stay in the store with cancelled=true). 0 is used once for single-occurrence
  // exams, then 1..99.
  async nextExamNumber(examType) {
    const type = Number(examType);
    const exams = await this._read('exams', (store) => store.getAll());
    const used = new Set(
      exams
        .filter((e) => Number(e.examType) === type && Number.isInteger(e.examNumber))
        .map((e) => Number(e.examNumber)),
    );
    for (let n = 0; n <= 99; n++) {
      if (!used.has(n)) return n;
    }
    return null; // exhausted
  }

  async getSetting(key) {
    const record = await this._read('settings', (store) => store.get(key));
    return record ? record.value : undefined;
  }

  async setSetting(key, value) {
    return this._write('settings', async (store) => {
      store.put({ key, value, updatedAt: Date.now() });
    });
  }

  async createExam(exam) {
    if (!exam.id) exam.id = `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const stored = {
      ...exam,
      // Metadata M01 defaults (absent fields stay absent for legacy exams).
      recordId: exam.recordId ?? exam.id,
      cancelled: exam.cancelled ?? false,
      createdAt: exam.createdAt ?? Date.now(),
    };
    return this._write('exams', (store) => store.put(stored));
  }

  // Cancel an examination without deleting it (numbers are never recycled).
  async cancelExam(id) {
    const existing = await this._read('exams', (store) => store.get(id));
    if (!existing) return null;
    const updated = { ...existing, cancelled: true, cancelledAt: Date.now() };
    await this._write('exams', (store) => store.put(updated));
    return updated;
  }

  async getAllExams() {
    return this._read('exams', (store) => store.getAll());
  }

  async updateExam(exam) {
    return this._write('exams', (store) => store.put(exam));
  }

  async deleteExam(id) {
    return this._write('exams', (store) => store.delete(id));
  }

  async createResult(result) {
    if (!result.id) result.id = `result-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const stored = {
      ...result,
      reads: compactReads(result.reads),
      status: result.status ?? 'pending-review',
      attachment: result.attachment ?? 'pending',
      reviewItems: result.reviewItems ?? [],
      // Metadata M01: keep the machine-read metadata snapshot and an audit trail
      // of corrections, so the original scan is never lost.
      metadata: result.metadata ?? null,
      metadataCorrections: result.metadataCorrections ?? [],
      lastBackupAt: result.lastBackupAt ?? null,
      resultsSinceBackup: result.resultsSinceBackup ?? 0,
    };
    const existing = await this._read('results', (store) =>
      store.index('byRoll').get([result.rollNumber, result.examId]),
    );
    if (existing) {
      throw new ResultConflictError({
        examId: result.examId,
        rollNumber: result.rollNumber,
      });
    }
    return this._write('results', (store) => store.put(stored));
  }

  async createKeySet(keySet) {
    if (!keySet.id) keySet.id = `keyset-${Date.now()}`;
    await this._write('keySets', (store) => store.put(keySet));
    return keySet;
  }

  async deleteKeySet(id) {
    return this._write('keySets', (store) => store.delete(id));
  }

  async getKeySet(id) {
    return this._read('keySets', (store) => store.get(id));
  }

  async getKeySetsByExam(examId) {
    return this._read('keySets', (store) => store.index('byExam').getAll(examId));
  }

  async getResult(id) {
    const stored = await this._read('results', (store) => store.get(id));
    if (!stored) return null;
    return { ...stored, reads: expandReads(stored.reads) };
  }

  async getAllResults(examId) {
    return this._read('results', (store) => store.index('byExam').getAll(examId));
  }

  async deleteResult(id) {
    return this._write('results', (store) => store.delete(id));
  }

  async initSettings() {
    await this.setSetting('keepScans', (await this.getSetting('keepScans')) ?? true);
    await this.setSetting('modelDownloaded', (await this.getSetting('modelDownloaded')) ?? false);
    await this.setSetting('lastBackupAt', (await this.getSetting('lastBackupAt')) ?? null);
    await this.setSetting('resultsSinceBackup', (await this.getSetting('resultsSinceBackup')) ?? 0);
  }

  async requestStoragePersistence() {
    const nav = globalThis.navigator;
    if (!nav || !nav.storage || typeof nav.storage.persist !== 'function') return false;
    return Boolean(await nav.storage.persist());
  }

  async queryStorage() {
    const nav = globalThis.navigator;
    if (!nav || !nav.storage || typeof nav.storage.queryUsageAndQuota !== 'function') return null;
    return nav.storage.queryUsageAndQuota();
  }

  async setBackupState(lastBackupAt, resultsSinceBackup) {
    await this.setSetting('lastBackupAt', lastBackupAt ?? null);
    await this.setSetting('resultsSinceBackup', Number(resultsSinceBackup ?? 0));
  }

  async storageAlert() {
    await this.initSettings();
    const now = Date.now();
    const lastBackupAt = await this.getSetting('lastBackupAt');
    const resultsSinceBackup = await this.getSetting('resultsSinceBackup');
    const backupReminder =
      lastBackupAt === null || lastBackupAt === undefined || lastBackupAt === 0
        ? true
        : (now - new Date(lastBackupAt).getTime()) / MS_PER_DAY >= DAYS_BETWEEN_BACKUP_REMINDER
          || Number(resultsSinceBackup ?? 0) >= RESULTS_SINCE_BACKUP_THRESHOLD;
    const quota = await this.queryStorage();
    const quotaPercent = quota && quota.quota ? quota.usage / quota.quota : null;
    const quotaWarning = quotaPercent !== null && quotaPercent >= STORAGE_QUOTA_WARNING_THRESHOLD;
    return { backupReminder, quotaWarning, quotaPercent, severity: quotaWarning || backupReminder ? 'warning' : 'ok' };
  }
}

export async function openEvalBeeClone() {
  const db = await new EvalBeeClone().open();
  await db.seedExamTypes();
  return db;
}
