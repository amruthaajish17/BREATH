import { openDB } from 'idb';
import type { OfflineAction } from '../types/breath';

const DB_NAME = 'breath-offline-db';
const STORE_NAME = 'action_queue';
const DB_VERSION = 1;

async function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    },
  });
}

export async function enqueueOfflineAction(action: OfflineAction): Promise<void> {
  const db = await getDb();
  await db.put(STORE_NAME, action);
}

export async function getQueuedOfflineActions(accountId: string): Promise<OfflineAction[]> {
  const db = await getDb();
  const all = (await db.getAll(STORE_NAME)) as OfflineAction[];
  return all
    .filter((item) => item.accountId === accountId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function removeOfflineAction(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_NAME, id);
}

export async function purgeAllOfflineData(): Promise<void> {
  const db = await getDb();
  await db.clear(STORE_NAME);
}
