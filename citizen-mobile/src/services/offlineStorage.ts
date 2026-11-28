import type { OfflinePendingReport, SavedReportRecord } from '../types/incident';

const MY_REPORTS_KEY = 'sentinel_pol_my_reports_v1';
const DB_NAME = 'sentinel_pol_citizen_db';
const DB_VERSION = 1;
const STORE_NAME = 'pending_reports';
const FALLBACK_QUEUE_KEY = 'sentinel_pol_offline_queue_fallback_v1';

export function getMyReports(): SavedReportRecord[] {
  try {
    const raw = localStorage.getItem(MY_REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedReportRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMyReport(record: SavedReportRecord): SavedReportRecord[] {
  const current = getMyReports().filter((r) => r.trackingCode !== record.trackingCode);
  const updated = [record, ...current].slice(0, 50);
  try {
    localStorage.setItem(MY_REPORTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function getOfflineQueue(): Promise<OfflinePendingReport[]> {
  try {
    const db = await openOfflineDb();
    return await new Promise<OfflinePendingReport[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as OfflinePendingReport[]) || [];
        items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_QUEUE_KEY);
      return raw ? (JSON.parse(raw) as OfflinePendingReport[]) : [];
    } catch {
      return [];
    }
  }
}

export async function enqueueOfflineReport(report: OfflinePendingReport): Promise<void> {
  try {
    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(report);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    const existing = await getOfflineQueue();
    const withoutBlobs: OfflinePendingReport = {
      ...report,
      evidences: [],
    };
    localStorage.setItem(FALLBACK_QUEUE_KEY, JSON.stringify([...existing, withoutBlobs]));
  }
}

export async function updateOfflineReport(report: OfflinePendingReport): Promise<void> {
  await enqueueOfflineReport(report);
}

export async function removeOfflineReport(id: string): Promise<void> {
  try {
    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    const existing = await getOfflineQueue();
    const filtered = existing.filter((item) => item.id !== id);
    localStorage.setItem(FALLBACK_QUEUE_KEY, JSON.stringify(filtered));
  }
}
