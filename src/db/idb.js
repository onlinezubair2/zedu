// Promise-wrapped IndexedDB primitives for the EvalBee Clone storage layer.
// Every operation that touches IndexedDB returns a Promise; no raw IDBRequest
// callbacks escape this module (P0.2 spec: promise-wrapped helpers, never raw
// callbacks).

export function createStore(db, def) {
  const store = db.createObjectStore(def.name, {
    keyPath: def.keyPath,
    autoIncrement: def.autoIncrement ?? false,
  });
  for (const index of def.indexes ?? []) {
    store.createIndex(index.name, index.keyPath, { unique: index.unique ?? false });
  }
}

export function promisifyRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function promisifyTransaction(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(tx.result);
    tx.onabort = () => reject(tx.error ?? new Error('transaction aborted'));
    tx.onerror = () => reject(tx.error);
  });
}

export function transaction(db, storeNames, mode = 'readonly') {
  const storeArray = Array.isArray(storeNames) ? storeNames : [storeNames];
  return promisifyTransaction(db.transaction(storeArray, mode));
}

export async function withTransaction(db, storeNames, mode, fn) {
  const storeArray = Array.isArray(storeNames) ? storeNames : [storeNames];
  const tx = db.transaction(storeArray, mode);
  // Single-store contract: fn receives the first named store (tx.objectStore
  // index-1). Every internal caller (Database _read/_write) passes exactly one
  // store name; the transaction may still reference multiple stores, but fn
  // receives the first. Using tx.store here was a latent bug — it silently
  // returned only store 0 and never exercised a genuine multi-store fn.
  const store = tx.objectStore(storeArray[0]);
  try {
    const result = await fn(store, tx);
    const value =
      result &&
      typeof result === 'object' &&
      'onsuccess' in result &&
      typeof result.then !== 'function'
        ? await promisifyRequest(result)
        : result;
    await promisifyTransaction(tx);
    return value;
  } catch (error) {
    tx.abort();
    throw error;
  }
}

export async function dbCount(db) {
  let total = 0;
  for (let i = 0; i < db.objectStoreNames.length; i++) {
    const name = db.objectStoreNames.item(i);
    const count = await promisifyRequest(
      db.transaction([name]).objectStore(name).count(),
    );
    total += count;
  }
  return total;
}
