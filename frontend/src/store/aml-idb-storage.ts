import type { StateStorage } from 'zustand/middleware';

const DB_NAME = 'intelligent-aml-idb-v1';
const STORE_NAME = 'workspace';
const memoryFallback = new Map<string, string>();

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * IndexedDB StateStorage adapter for Zustand persist.
 * Falls back cleanly to in-memory storage in SSR or Vitest environments (never writes PII to localStorage/sessionStorage).
 */
export const indexedDbStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
      return memoryFallback.get(name) ?? null;
    }
    try {
      const db = await openDatabase();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(name);
        req.onsuccess = () => resolve((req.result as string) ?? null);
        req.onerror = () => resolve(memoryFallback.get(name) ?? null);
      });
    } catch {
      return memoryFallback.get(name) ?? null;
    }
  },

  setItem: async (name: string, value: string): Promise<void> => {
    memoryFallback.set(name, value);
    if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
      return;
    }
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(value, name);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Fallback already captured in memoryFallback
    }
  },

  removeItem: async (name: string): Promise<void> => {
    memoryFallback.delete(name);
    if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
      return;
    }
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(name);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignore cleanup errors
    }
  },
};
