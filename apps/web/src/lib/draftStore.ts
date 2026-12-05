/** Tiny IndexedDB store for a recording handed from the karaoke booth to the upload form. */
const DB = "davimax-drafts";
const STORE = "drafts";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export interface Draft {
  blob: Blob;
  name: string;
  title: string;
  cover?: Blob;
}

export async function putDraft(key: string, draft: Draft) {
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(draft, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function takeDraft(key: string): Promise<Draft | undefined> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const req = store.get(key);
    req.onsuccess = () => {
      store.delete(key);
      resolve(req.result as Draft | undefined);
    };
    req.onerror = () => reject(req.error);
  });
}
