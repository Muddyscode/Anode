// IndexedDB on the device: one record for the State, and blobs (photos, signed PDFs) by key.

const DB = "anode";
const VERSION = 1;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, VERSION);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("kv");
      req.result.createObjectStore("blobs");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

let dbPromise: Promise<IDBDatabase> | null = null;
const db = () => (dbPromise ??= open());

async function run<T>(store: "kv" | "blobs", mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, mode);
    const req = f(tx.objectStore(store));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const readState = () => run<unknown>("kv", "readonly", (s) => s.get("state"));
export const writeState = (state: unknown) => run("kv", "readwrite", (s) => s.put(state, "state"));
export const putBlob = (key: string, blob: Blob) => run("blobs", "readwrite", (s) => s.put(blob, key));
export const getBlob = (key: string) => run<Blob | undefined>("blobs", "readonly", (s) => s.get(key));
export async function clearAll() {
  await run("kv", "readwrite", (s) => s.clear());
  await run("blobs", "readwrite", (s) => s.clear());
}
