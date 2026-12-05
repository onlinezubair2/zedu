// Self-test: idb.js withTransaction (AUD-DB-002) and backup.js restoreWithRollback
// (AUD-DB-001). Uses fake IDB handles so no browser/IndexedDB is required.

import * as assertRaw from 'node:assert/strict';
import { withTransaction } from '../src/db/idb.js';
import { restoreWithRollback } from '../src/db/backup.js';

// Count each assertion so the test runner reports a real total.
let assertionCount = 0;
const assert = {
  equal: (...a) => { assertRaw.equal(...a); assertionCount++; },
  rejects: (...a) => { return assertRaw.rejects(...a).then((r) => { assertionCount++; return r; }); },
  ok: (...a) => { assertRaw.ok(...a); assertionCount++; },
};

// ---- fake IDB transaction/db for withTransaction --------------------------
class FakeTx {
  constructor(names, mode) {
    this.names = names;
    this.mode = mode;
    this._store = undefined;
    this.storeAccessed = false;
    this.oncomplete = null;
    this.onabort = null;
    this.onerror = null;
    this.result = { completed: false };
    // Fire completion whenever oncomplete is assigned (mimics the IDB engine).
    Object.defineProperty(this, 'oncomplete', {
      get: () => this._oncomplete,
      set: (fn) => {
        this._oncomplete = fn;
        queueMicrotask(() => {
          if (this._oncomplete) this._oncomplete();
        });
      },
    });
  }

  objectStore(name) {
    this._store = { name, ops: [] };
    return this._store;
  }

  get store() {
    this.storeAccessed = true;
    return this._store ?? this.objectStore(this.names[0]);
  }

  abort() {
    this.result = { aborted: true };
    if (this.onabort) this.onabort();
  }
}

function makeFakeDb() {
  const txs = [];
  const db = {
    transaction(names, mode) {
      const list = Array.isArray(names) ? names : [names];
      const tx = new FakeTx(list, mode);
      txs.push(tx);
      return tx;
    },
  };
  return { db, txs };
}

// ---- fake DB for restoreWithRollback --------------------------------------
function makeFakeDbInstance(seed = {}) {
  return {
    tables: JSON.parse(JSON.stringify(seed)),
    dump() {
      return Promise.resolve(JSON.parse(JSON.stringify(this.tables)));
    },
    restore(tables) {
      return Promise.resolve().then(() => {
        this.tables = JSON.parse(JSON.stringify(tables));
      });
    },
  };
}

let passed = 0;
function test(name, fn) {
  pending.push(async () => {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  });
}
const pending = [];

console.log('\n  [withTransaction]');

test('passes the first store to fn and resolves', async () => {
  const { db } = makeFakeDb();
  const result = await withTransaction(db, 'exams', 'readwrite', (store) => {
    return { storeName: store.name, ok: true };
  });
  assert.equal(result.storeName, 'exams');
  assert.ok(result.ok);
});

test('multi-store path uses tx.objectStore(first), never tx.store (AUD-DB-002)', async () => {
  const { db, txs } = makeFakeDb();
  // fn returns a promise we can inspect after the tx is created.
  let seenStore;
  await withTransaction(db, ['exams', 'results'], 'readonly', (store) => {
    seenStore = store;
    return 42;
  });
  assert.ok(txs.length === 1, 'one transaction created');
  assert.equal(seenStore.name, 'exams', 'fn receives the first named store');
  assert.equal(txs[0].storeAccessed, false, 'tx.store getter must not be read');
});

test('rolls back the transaction when fn throws', async () => {
  const { db, txs } = makeFakeDb();
  await assert.rejects(
    () => withTransaction(db, 'exams', 'readwrite', () => {
      throw new Error('boom');
    }),
    /boom/,
  );
  assert.equal(txs[0].result.aborted, true, 'tx must be aborted on failure');
});

console.log('\n  [restoreWithRollback / AUD-DB-001]');

test('commits both DBs when every import succeeds', async () => {
  const db1 = makeFakeDbInstance({ key: 'old1' });
  const db2 = makeFakeDbInstance({ key: 'old2' });
  await restoreWithRollback(
    [
      { key: 'EvalBeeClone', db: db1 },
      { key: 'EvalBeeRecords', db: db2 },
    ],
    {
      EvalBeeClone: { tables: { key: 'new1' } },
      EvalBeeRecords: { tables: { key: 'new2' } },
    },
  );
  assert.equal(db1.tables.key, 'new1');
  assert.equal(db2.tables.key, 'new2');
});

test('rolls back the first DB when the second import fails (AUD-DB-001)', async () => {
  const db1 = makeFakeDbInstance({ key: 'safe' });
  const db2 = makeFakeDbInstance({ key: 'safe' });
  const bad2 = { tables: { key: 'partial' } };
  // restore() throws only on the first (import) call, then succeeds on rollback.
  const throwing = {
    ...db2,
    _calls: 0,
    restore() {
      this._calls += 1;
      if (this._calls === 1) throw new Error('disk full');
      return Promise.resolve();
    },
  };
  await assert.rejects(
    async () => {
      await restoreWithRollback(
        [
          { key: 'EvalBeeClone', db: db1 },
          // second db's restore() throws to simulate a partial-restore failure
          { key: 'EvalBeeRecords', db: throwing },
        ],
        {
          EvalBeeClone: { tables: { key: 'restored' } },
          EvalBeeRecords: { tables: bad2 },
        },
      );
    },
    /disk full/,
  );
  // db1 was fully committed before the failure; it must be rolled back to snapshot.
  assert.equal(db1.tables.key, 'safe', 'first DB rolled back to pre-import snapshot');
});

test('rolls back every DB in the chain on failure', async () => {
  const db1 = makeFakeDbInstance({ k: 'a' });
  const db2 = makeFakeDbInstance({ k: 'b' });
  let calls = 0;
  // third db throws on import (1st call), succeeds on rollback (2nd call)
  const throwing = makeFakeDbInstance({ k: 'c' });
  throwing.restore = () => {
    calls += 1;
    if (calls === 1) throw new Error('write failed');
    return Promise.resolve();
  };
  await assert.rejects(
    async () => {
      await restoreWithRollback(
        [
          { key: 'A', db: db1 },
          { key: 'B', db: db2 },
          { key: 'C', db: throwing },
        ],
        { A: { tables: { k: '1' } }, B: { tables: { k: '2' } }, C: { tables: { k: '9' } } },
      );
    },
    /write failed/,
  );
  assert.equal(db1.tables.k, 'a', 'db1 rolled back to snapshot');
  assert.equal(db2.tables.k, 'b', 'db2 rolled back to snapshot');
});

await Promise.all(pending.map((t) => t()));

console.log('\n═══════════════════════════════════════════════════════════');
console.log(`  Results: ${passed} tests, ${assertionCount} assertions passed`);
console.log('═══════════════════════════════════════════════════════════\n');
