// Backup helpers (P0.2). A backup captures both databases in a versioned JSON
// blob so a device wipe is recoverable. restore() writes rows back by key and is
// idempotent (D-023).

import { openEvalBeeClone } from './evalbee-clone.js';
import { openEvalBeeRecords } from './evalbee-records.js';

export async function exportDatabase(db) {
  return {
    backupVersion: 1,
    db: db.def.name,
    version: db.def.version,
    dumpedAt: Date.now(),
    tables: await db.dump(),
  };
}

export async function exportBackup() {
  const clone = await openEvalBeeClone();
  const records = await openEvalBeeRecords();
  try {
    return {
      backupVersion: 1,
      exportedAt: Date.now(),
      databases: {
        EvalBeeClone: await exportDatabase(clone),
        EvalBeeRecords: await exportDatabase(records),
      },
    };
  } finally {
    await clone.close();
    await records.close();
  }
}

export async function importDatabase(db, backup) {
  await db.restore(backup.tables, { replace: true });
  return db;
}

// Which store a foreign-key field points into, for referential validation.
// (Integration plan §10.3: import validation must detect malformed references
// and duplicate IDs.)
const REFERENCES = [
  { store: 'teachingAssignments', field: 'institutionId', target: 'institutions' },
  { store: 'teachingAssignments', field: 'teacherId', target: 'teacher' },
  { store: 'institutionMemberships', field: 'institutionId', target: 'institutions' },
  { store: 'institutionMemberships', field: 'userId', target: 'users' },
  { store: 'syllabi', field: 'institutionId', target: 'institutions' },
  { store: 'syllabusVersions', field: 'syllabusId', target: 'syllabi' },
  { store: 'enrolments', field: 'studentId', target: 'students' },
  { store: 'students', field: 'classId', target: 'classes' },
];

/**
 * Validate the tables of one database backup. Returns an array of problems
 * (empty when valid). Pure: takes the dumped `tables` object, never touches
 * IndexedDB, so it is unit-testable.
 *
 * Checks:
 *  - every table is an array of objects
 *  - every row has a non-empty key (`id` or the store's key path)
 *  - no duplicate keys within a store
 *  - declared foreign references resolve to an existing key in the target store
 * @param {object} tables - { storeName: rows[] }
 * @param {{keyPaths?:Record<string,string>, allowDangling?:boolean}} [opts]
 * @returns {Array<{store:string, key?:string, problem:string}>}
 */
export function validateBackupTables(tables, opts = {}) {
  const problems = [];
  if (!tables || typeof tables !== 'object') {
    return [{ store: '*', problem: 'tables is not an object' }];
  }
  const keyPaths = opts.keyPaths || {};
  const keysByStore = {};

  for (const [store, rows] of Object.entries(tables)) {
    if (!Array.isArray(rows)) {
      problems.push({ store, problem: 'store is not an array' });
      continue;
    }
    const keyPath = keyPaths[store] || 'id';
    const seen = new Set();
    keysByStore[store] = seen;
    for (const row of rows) {
      if (!row || typeof row !== 'object') {
        problems.push({ store, problem: 'row is not an object' });
        continue;
      }
      const key = row[keyPath];
      if (key === undefined || key === null || key === '') {
        problems.push({ store, problem: `row missing key "${keyPath}"` });
        continue;
      }
      if (seen.has(key)) {
        problems.push({ store, key: String(key), problem: 'duplicate key' });
      }
      seen.add(key);
    }
  }

  if (!opts.allowDangling) {
    for (const ref of REFERENCES) {
      const rows = tables[ref.store];
      if (!Array.isArray(rows)) continue;
      const targetKeys = keysByStore[ref.target];
      if (!targetKeys) continue; // target store not present in this backup
      for (const row of rows) {
        const value = row?.[ref.field];
        if (value === undefined || value === null || value === '') continue;
        if (!targetKeys.has(value)) {
          problems.push({
            store: ref.store,
            key: String(row[keyPaths[ref.store] || 'id'] ?? '?'),
            problem: `dangling reference ${ref.field}=${value} (no such ${ref.target})`,
          });
        }
      }
    }
  }
  return problems;
}

export async function importBackup(backup) {
  const { databases } = backup || {};
  if (!databases || typeof databases !== 'object') {
    throw new Error('Invalid backup: missing databases');
  }
  const dbPairs = [];

  // Two separate IndexedDB databases cannot share a single transaction, so
  // atomicity across them is achieved by snapshotting each DB's pre-import
  // state BEFORE mutating it (AUD-DB-001). If any later import throws, every
  // already-restored DB is rolled back to that snapshot instead of being left
  // half-migrated.
  if (databases?.EvalBeeClone) dbPairs.push({ key: 'EvalBeeClone', db: await openEvalBeeClone() });
  if (databases?.EvalBeeRecords) dbPairs.push({ key: 'EvalBeeRecords', db: await openEvalBeeRecords() });

  // Validate every database BEFORE mutating anything (§10.3): malformed tables,
  // duplicate keys, and dangling references reject the whole import.
  const problems = [];
  for (const { key, db } of dbPairs) {
    const keyPaths = Object.fromEntries((db.def?.stores ?? []).map((s) => [s.name, s.keyPath]));
    const found = validateBackupTables(databases[key]?.tables, { keyPaths });
    for (const p of found) problems.push({ db: key, ...p });
  }
  if (problems.length > 0) {
    for (const { db } of dbPairs) await db.close?.();
    const err = new Error(`Invalid backup: ${problems.length} problem(s)`);
    err.problems = problems;
    throw err;
  }

  await restoreWithRollback(dbPairs, databases);

  return {
    EvalBeeClone: dbPairs.find((p) => p.key === 'EvalBeeClone')?.db,
    EvalBeeRecords: dbPairs.find((p) => p.key === 'EvalBeeRecords')?.db,
  };
}

// Snapshot each DB before mutating, then roll back every DB on any failure
// (AUD-DB-001). Exported for testing without opening real IndexedDB handles.
export async function restoreWithRollback(dbPairs, databases) {
  try {
    for (const { key, db } of dbPairs) {
      db.__rollbackSnapshot = await db.dump();
      await importDatabase(db, databases[key]);
    }
  } catch (error) {
    for (const { db } of dbPairs) {
      if (db.__rollbackSnapshot) await db.restore(db.__rollbackSnapshot, { replace: true }).catch(() => {});
    }
    throw error;
  }
}
