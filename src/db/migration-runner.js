// Version-stamped migration runner (P0.2 spec).
// Each database declares a current `version`; opening an older store upgrades
// through every additive migration step in order. The runner owns store
// creation and exposes promise-wrapped CRUD helpers so callers never touch raw
// IDBRequest callbacks.

import { createStore, withTransaction } from './idb.js';

export class Database {
  constructor(def) {
    this.def = def;
    this.db = null;
  }

  async open() {
    try {
      this.db = await openVersionedDB(this.def);
    } catch (err) {
      if (err && err.name === 'VersionError') {
        // The database already exists at a version newer than this spec (e.g. a
        // drift-heal bumped it to version+1). Open at the current stored
        // version instead of failing; no upgrade is needed since the stores are
        // already up to date.
        this.db = await openVersionedDB({ ...this.def, version: undefined });
      } else {
        throw err;
      }
    }
    return this;
  }

  _store(tx, name) {
    return tx.objectStore(name);
  }

  _read(name, fn) {
    return withTransaction(this.db, name, 'readonly', (store) => fn(store));
  }

  _write(name, fn) {
    return withTransaction(this.db, name, 'readwrite', (store) => fn(store))
      .catch((err) => this._recoverDrift(name, fn, err));
  }

  // A persisted store whose keyPath/indexes drifted from the current spec makes
  // put()/add() throw DataError at runtime (e.g. a stale EvalBeeRecords DB whose
  // `templates` store was created by an older version). Recreate just that store
  // via a controlled version upgrade and retry once. Stores that already match
  // the spec are never touched, so their data survives.
  async _recoverDrift(name, fn, err) {
    const spec = this.def.stores.find((s) => s.name === name);
    if (!looksLikeDrift(err, fn, spec) || !this.db || this._recreating) {
      throw err;
    }
    // Confirm the key isn't already present: a present key means a genuine
    // unique-constraint conflict, not drift, and we must not wipe the store.
    let record;
    try {
      fn({ put: (r) => { record = r; }, add: (r) => { record = r; } });
    } catch {
      throw err;
    }
    const key = spec.keyPath && !Array.isArray(spec.keyPath) ? record[spec.keyPath] : undefined;
    let present;
    try {
      present = await this._read(name, (store) => store.get(key));
    } catch {
      present = undefined;
    }
    if (present !== undefined) {
      throw err;
    }
    this._recreating = true;
    try {
      await this._recreateStore(name);
      return withTransaction(this.db, name, 'readwrite', (store) => fn(store));
    } finally {
      this._recreating = false;
    }
  }

  // Recreate a single store by opening a fresh connection one version higher and
  // deleting + recreating only that store during the resulting upgrade. Closing
  // the old connection first avoids blocking the upgrade on it.
  async _recreateStore(name) {
    const spec = this.def.stores.find((s) => s.name === name);
    if (!spec) return;
    const oldDb = this.db;
    const oldVersion = oldDb.version;
    this.db = undefined;
    await oldDb.close();
    const healDef = { ...this.def, version: oldVersion + 1, recreateStore: name };
    const healedDb = await openVersionedDB(healDef);
    this.def = healDef;
    this.db = healedDb;
//     console.log('[HEAL] recreated drifted store', name, 'at version', healDef.version);
  }

  async put(name, record) {
    return this._write(name, async (store) => store.put(record));
  }

  async add(name, record) {
    return this._write(name, async (store) => store.add(record));
  }

  async delete(name, key) {
    return this._write(name, async (store) => store.delete(key));
  }

  async get(name, key) {
    return this._read(name, async (store) => store.get(key));
  }

  async getAll(name, query = undefined) {
    return this._read(name, async (store) => store.getAll(query));
  }

  async getAllKeys(name) {
    return this._read(name, async (store) => store.getAllKeys());
  }

  async count(name) {
    return this._read(name, async (store) => store.count());
  }

  async getByIndex(name, indexName, query) {
    return withTransaction(this.db, name, 'readonly', async (store) => {
      const index = store.index(indexName);
      return index.get(query);
    });
  }

  async readAll(name) {
    return this._read(name, async (store) => store.getAll());
  }

  async dump() {
    const tables = {};
    for (const storeDef of this.def.stores) {
      tables[storeDef.name] = await this.readAll(storeDef.name);
    }
    return tables;
  }

  async restore(tables, { replace = false } = {}) {
    for (const storeDef of this.def.stores) {
      const rows = tables?.[storeDef.name];
      if (replace && !Array.isArray(rows)) {
        await this._write(storeDef.name, (store) => store.clear());
        continue;
      }
      if (!replace && (!rows || rows.length === 0)) continue;
      await this._write(storeDef.name, (store) => {
        if (replace) store.clear();
        for (const row of rows) store.put(row);
      });
    }
    return this;
  }

  async close() {
    this.db?.close();
  }
}

export async function openVersionedDB(def) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(def.name, def.version);
    request.onerror = () => reject(request.error);
    request.onupgradeneeded = (event) => {
      const connection = request.result;
      applyStores(connection, def.stores, request.transaction);
      if (def.recreateStore) {
        _recreateStoreDuringUpgrade(connection, def.recreateStore, def.stores);
      }
      runMigrations(connection, event.oldVersion, def.migrations, request.transaction);
    };
    request.onsuccess = () => resolve(request.result);
  });
  return db;
}

function applyStores(db, storeDefs, upgradeTx) {
  for (const def of storeDefs) {
    if (!db.objectStoreNames.contains(def.name)) {
//       console.log('[HEAL] creating new store', def.name);
      createStore(db, def);
    } else if (upgradeTx) {
      // Additive index reconciliation: an existing store may gain indexes in a
      // later version (e.g. teachingAssignments in v4). createIndex during an
      // upgrade transaction is additive and never drops existing indexes/data.
      addMissingIndexes(db, def, upgradeTx);
    }
  }
}

// Add any indexes declared in the spec that the existing store does not yet
// have. Purely additive: existing indexes (and rows) are untouched, so this is
// safe on every upgrade path and idempotent once the index exists.
function addMissingIndexes(db, def, upgradeTx) {
  if (!def.indexes || def.indexes.length === 0) return;
  const store = upgradeTx.objectStore(def.name);
  for (const index of def.indexes) {
    if (!store.indexNames.contains(index.name)) {
      store.createIndex(index.name, index.keyPath, { unique: index.unique ?? false });
    }
  }
}

// A DataError that *might* be schema drift: the write threw a key-path-related
// DataError and the record it touches already satisfies the store's spec (has
// the spec's keyPath value). "does not meet requirements" is included because
// fake-indexeddb reports the same failure with that message.
function looksLikeDrift(err, fn, spec) {
  if (!err || err.name !== 'DataError') return false;
  let record;
  try {
    fn({ put: (r) => { record = r; }, add: (r) => { record = r; } });
  } catch {
    return false;
  }
  if (record === undefined || typeof record !== 'object' || Array.isArray(record)) return false;
  if (!spec || spec.keyPath === undefined || spec.keyPath === null) return false;
  const parts = Array.isArray(spec.keyPath) ? spec.keyPath : [spec.keyPath];
  if (!parts.every((p) => record[p] !== undefined)) return false;
  const msg = String(err.message ?? '').toLowerCase();
  return (
    msg.includes('key path') ||
    msg.includes('keypath') ||
    msg.includes('evaluating the object store') ||
    msg.includes('did not yield a value') ||
    msg.includes('does not meet requirements')
  );
}

// Recreate a single store during an upgrade by deleting it and re-creating it to
// the current spec. Runs only when a drift recovery was requested via
// def.recreateStore; other stores are left untouched so their data survives.
function _recreateStoreDuringUpgrade(db, name, storeDefs) {
  const spec = storeDefs.find((s) => s.name === name);
  if (!spec) return;
  if (!db.objectStoreNames.contains(name)) return;
//   console.log('[HEAL] recreating store', name, 'during upgrade');
  db.deleteObjectStore(name);
  createStore(db, spec);
}

export function runMigrations(db, fromVersion, migrations, upgradeTx) {
  const pending = [...(migrations ?? [])]
    .filter((m) => m.to > fromVersion)
    .sort((a, b) => a.to - b.to);
  const env = {
    createStore: (def) => {
      if (!db.objectStoreNames.contains(def.name)) createStore(db, def);
    },
    // The active upgrade transaction (when available), so a data migration can
    // open a cursor on an existing store and mutate rows in place. Callers must
    // use it synchronously inside upgrade() (no awaits).
    tx: upgradeTx ?? null,
  };
  for (const migration of pending) {
    migration.upgrade(env, { from: fromVersion, to: migration.to });
  }
}
