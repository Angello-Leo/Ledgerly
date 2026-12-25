// © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
// Tiny promise-based IndexedDB wrapper. No external deps.
const DB_NAME = 'budget-planner';
const DB_VERSION = 1;

let _db = null;
let _openPromise = null;
let _name = DB_NAME;

// Each account keeps its own database, so one person's data never shows up for another.
// Call with no argument for the original database.
export function useDatabase(account) {
  const name = account ? `${DB_NAME}-${account}` : DB_NAME;
  if (name === _name) return;
  _openPromise?.then((db) => db.close());
  _openPromise = null;
  _name = name;
}

// Cache the open *promise* so concurrent callers share a single connection
// request. Opening IndexedDB multiple times at once (e.g. during init) can
// deadlock when one of them triggers an upgrade, so this is important.
function open() {
  if (_openPromise) return _openPromise;
  _openPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(_name, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('transactions')) {
        const s = db.createObjectStore('transactions', { keyPath: 'id' });
        s.createIndex('date', 'date');
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => {
      _db = req.result;
      resolve(_db);
    };
    req.onerror = () => reject(req.error);
  });
  return _openPromise;
}

// Svelte $state wraps objects in proxies, which can't be cloned into IndexedDB.
// Values we persist are plain JSON, so round-trip through JSON to store plain
// copies. (Lists/objects of primitives work fine with structured clone too.)
function plain(value) {
  if (value == null) return value;
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return value;
  }
}

function store(name, mode) {
  return open().then((db) => db.transaction(name, mode).objectStore(name));
}

// Accepts a promise that resolves to an IDBRequest, then resolves with the
// request's result. (Callers pass `store(...).then(s => s.getAll())`, which is
// a promise of a request — not the request itself.)
function unwrap(requestPromise) {
  return requestPromise.then(
    (request) =>
      new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      })
  );
}

export const getAllTx = () => unwrap(store('transactions', 'readonly').then((s) => s.getAll()));
export const putTx = (t) => unwrap(store('transactions', 'readwrite').then((s) => s.put(plain(t))));
export const deleteTx = (id) => unwrap(store('transactions', 'readwrite').then((s) => s.delete(id)));

// Read-modify-write several transactions in one atomic step, so an edit made while syncing
// can't slip in between. `merge(current, item)` returns the row to store, null to remove
// it, or undefined to leave it as is. Resolves to the number of rows changed.
export async function mergeTx(items, merge) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('transactions', 'readwrite');
    const rows = tx.objectStore('transactions');
    let changes = 0;
    for (const item of items) {
      rows.get(item.id).onsuccess = (e) => {
        const next = merge(e.target.result, item);
        if (next === undefined) return;
        changes++;
        if (next === null) rows.delete(item.id);
        else rows.put(next);
      };
    }
    tx.oncomplete = () => resolve(changes);
    tx.onabort = () => reject(tx.error);
  });
}

export async function getMeta(id) {
  try {
    return await unwrap(store('meta', 'readonly').then((s) => s.get(id)));
  } catch {
    return undefined;
  }
}
export const setMeta = (id, val) => unwrap(store('meta', 'readwrite').then((s) => s.put({ id, val: plain(val) })));

export async function clearAll() {
  const db = await open();
  const clearReq = (name) =>
    new Promise((resolve, reject) => {
      const req = db.transaction(name, 'readwrite').objectStore(name).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  await clearReq('transactions');
  await clearReq('meta');
}
