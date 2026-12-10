import { db, type WTrackDatabase } from '../db.ts';
import type { SyncDeletion, SyncTable } from '../types.ts';

/**
 * Records that items were deleted locally so the next cloud sync can send the deletions.
 * Must run inside a transaction that includes `database.syncDeletions`.
 */
export async function recordSyncDeletions(
  table: SyncTable,
  ids: string[],
  database: WTrackDatabase = db,
): Promise<void> {
  if (ids.length === 0) return;
  const deletedAt = new Date().toISOString();
  await database.syncDeletions.bulkPut(
    ids.map((id) => ({ key: `${table}:${id}`, table, id, deletedAt })),
  );
}

export async function recordSyncDeletion(
  table: SyncTable,
  id: string,
  database: WTrackDatabase = db,
): Promise<void> {
  await recordSyncDeletions(table, [id], database);
}

export async function getPendingSyncDeletions(
  database: WTrackDatabase = db,
): Promise<SyncDeletion[]> {
  return database.syncDeletions.toArray();
}

/**
 * Removes deletions once the cloud has accepted them. Only removes the exact records that
 * were sent, so a deletion made while a sync was in flight is kept for the next sync.
 */
export async function clearSentSyncDeletions(
  sent: SyncDeletion[],
  database: WTrackDatabase = db,
): Promise<void> {
  if (sent.length === 0) return;
  await database.transaction('rw', database.syncDeletions, async () => {
    for (const record of sent) {
      const current = await database.syncDeletions.get(record.key);
      if (current && current.deletedAt === record.deletedAt) {
        await database.syncDeletions.delete(record.key);
      }
    }
  });
}
