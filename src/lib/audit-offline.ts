import { AgencyRole, AuditEntry, OfflineQueueItem } from "@/types/disaster";

export function computeIntegrityHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (
    (h2 >>> 0).toString(16).padStart(8, "0") +
    (h1 >>> 0).toString(16).padStart(4, "0").slice(0, 4)
  );
}

export function createAuditEntry(params: {
  prevLog: AuditEntry[];
  actor: string;
  agency: AgencyRole;
  action: string;
  targetCode: string;
  beforeState: string;
  afterState: string;
}): AuditEntry {
  const seq = (params.prevLog[0]?.seq || 0) + 1;
  const prevHash = params.prevLog[0]?.integrityHash || "000000000000";
  const timestamp = new Date().toISOString();
  const payload = `${seq}|${timestamp}|${params.actor}|${params.action}|${params.targetCode}|${params.beforeState}|${params.afterState}|${prevHash}`;

  return {
    id: `aud-${Date.now()}-${seq}`,
    seq,
    timestamp,
    actor: params.actor,
    agency: params.agency,
    action: params.action,
    targetCode: params.targetCode,
    beforeState: params.beforeState,
    afterState: params.afterState,
    integrityHash: computeIntegrityHash(payload),
  };
}

const DB_NAME = "disasteros_offline_db";
const STORE_NAME = "sync_queue";

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueueOfflineItem(item: OfflineQueueItem): Promise<void> {
  try {
    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback if IndexedDB blocked
  }
}

export async function getOfflineQueue(): Promise<OfflineQueueItem[]> {
  try {
    const db = await openOfflineDb();
    return await new Promise<OfflineQueueItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function clearOfflineQueue(): Promise<void> {
  try {
    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}
