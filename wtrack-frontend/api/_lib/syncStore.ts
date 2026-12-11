import {
  MongoBulkWriteError,
  type AnyBulkWriteOperation,
  type Collection,
  type Db,
  type Document,
  type WriteError,
} from 'mongodb';
import {
  SYNC_COLLECTIONS,
  SYNC_TABLES,
  type SyncDeletion,
  type SyncRecord,
  type SyncSettings,
  type SyncTable,
} from './syncValidation.js';

/**
 * How the server resolves concurrent edits, per record:
 * - The copy with the newer `updatedAt` wins (last write wins).
 * - A record nobody has edited yet (`updatedAt === createdAt`, e.g. today's workout that a device
 *   created on its own when the Today page opened) never replaces a stored copy, and any edited
 *   copy replaces it. This stops a freshly opened device from undoing the other device's edits.
 * - Deletions are kept as `deleted: true` markers with `updatedAt` = the time of deletion, so they
 *   reach other devices and lose to edits made after them.
 * - Every write is stamped with `syncedAt` (server time); downloads ask for "changed since".
 */

/**
 * Matches a stored copy that `updatedAt` is allowed to replace. Whether the stored copy was never
 * edited is kept in its own `pristine` field, because MongoDB refuses `$expr` in an upsert filter.
 */
function replaceableBy(updatedAt: string): Document {
  return {
    $or: [{ updatedAt: { $lte: updatedAt } }, { updatedAt: { $exists: false } }, { pristine: true }],
  };
}

export function isPristine(record: { createdAt?: unknown; updatedAt?: unknown }): boolean {
  return typeof record.createdAt === 'string' && record.createdAt === record.updatedAt;
}

/**
 * Runs conditional upserts. When the stored copy is newer, the condition does not match, the
 * upsert tries to insert a second copy and the unique (userId, id) index refuses it: that
 * duplicate-key error means "kept the newer copy" and is ignored.
 */
async function bulkWriteKeepingNewer(
  collection: Collection,
  ops: AnyBulkWriteOperation<Document>[],
): Promise<void> {
  if (ops.length === 0) return;
  try {
    await collection.bulkWrite(ops, { ordered: false });
  } catch (err) {
    if (err instanceof MongoBulkWriteError) {
      const errors: readonly WriteError[] = Array.isArray(err.writeErrors)
        ? err.writeErrors
        : [err.writeErrors as WriteError];
      if (errors.length > 0 && errors.every((writeError) => writeError.code === 11000)) return;
    }
    throw err;
  }
}

export async function upsertRecords(
  db: Db,
  table: SyncTable,
  userId: string,
  records: SyncRecord[],
  syncedAt: string,
): Promise<void> {
  const ops: AnyBulkWriteOperation<Document>[] = records.map((record) => {
    const pristine = isPristine(record);
    const doc = { ...record, userId, deleted: false, pristine, syncedAt };
    if (pristine) {
      return {
        updateOne: { filter: { userId, id: record.id }, update: { $setOnInsert: doc }, upsert: true },
      };
    }
    return {
      updateOne: {
        filter: { userId, id: record.id, ...replaceableBy(record.updatedAt) },
        update: { $set: doc },
        upsert: true,
      },
    };
  });
  await bulkWriteKeepingNewer(db.collection(SYNC_COLLECTIONS[table]), ops);
}

export async function applyDeletions(
  db: Db,
  table: SyncTable,
  userId: string,
  deletions: SyncDeletion[],
  syncedAt: string,
): Promise<void> {
  const ops: AnyBulkWriteOperation<Document>[] = deletions.map((deletion) => ({
    updateOne: {
      filter: { userId, id: deletion.id, ...replaceableBy(deletion.deletedAt) },
      update: { $set: { deleted: true, pristine: false, updatedAt: deletion.deletedAt, syncedAt } },
      // Stored even if the record never reached the server, so a copy another device
      // created before the deletion cannot bring it back.
      upsert: true,
    },
  }));
  await bulkWriteKeepingNewer(db.collection(SYNC_COLLECTIONS[table]), ops);
}

function latest(...timestamps: Array<unknown>): string | undefined {
  const valid = timestamps.filter((t): t is string => typeof t === 'string' && t.length > 0);
  return valid.length > 0 ? valid.sort().at(-1) : undefined;
}

function isNewerOrEqual(incoming: string, stored: unknown): boolean {
  return typeof stored !== 'string' || incoming >= stored;
}

/** The version of the stored split: settings written before split versions existed have none. */
function storedSplitVersion(stored: Document | null): string | undefined {
  if (!stored) return undefined;
  if (typeof stored.splitUpdatedAt === 'string') return stored.splitUpdatedAt;
  const days = Array.isArray(stored.splitDays) ? (stored.splitDays as Document[]) : [];
  return latest(stored.splitConfig?.updatedAt, ...days.map((day) => day.updatedAt));
}

/** Settings sections (profile, goals, split) each keep whichever copy is newer. */
export async function writeSettings(
  db: Db,
  userId: string,
  settings: SyncSettings,
  syncedAt: string,
): Promise<void> {
  const collection = db.collection('user_settings');
  const stored = await collection.findOne({ userId });
  const update: Document = {};

  for (const key of ['profile', 'nutritionGoals', 'bodyStatsGoals'] as const) {
    const incoming = settings[key];
    if (incoming && isNewerOrEqual(incoming.updatedAt, stored?.[key]?.updatedAt)) {
      update[key] = incoming;
    }
  }
  // The starter-library marker is set once and kept whichever profile copy wins, so a device
  // that has not downloaded it yet (or an older copy of the app) cannot drop it by saving.
  const storedMarker = stored?.profile?.starterLibraryAddedAt;
  const incomingMarker = settings.profile?.starterLibraryAddedAt;
  if (update.profile && !incomingMarker && storedMarker) {
    update.profile = { ...update.profile, starterLibraryAddedAt: storedMarker };
  } else if (!update.profile && incomingMarker && !storedMarker) {
    update['profile.starterLibraryAddedAt'] = incomingMarker;
  }
  if (settings.split && isNewerOrEqual(settings.split.updatedAt, storedSplitVersion(stored))) {
    update.splitConfig = settings.split.config;
    update.splitDays = settings.split.days;
    update.splitUpdatedAt = settings.split.updatedAt;
  }

  if (Object.keys(update).length === 0) return;
  await collection.updateOne({ userId }, { $set: { ...update, userId, syncedAt } }, { upsert: true });
}

export interface SyncChanges {
  settings: SyncSettings | null;
  records: Record<SyncTable, Document[]>;
}

/** Everything changed after `since` (server time), or everything when `since` is null. */
export async function readChanges(
  db: Db,
  userId: string,
  since: string | null,
): Promise<SyncChanges> {
  const filter: Document = since ? { userId, syncedAt: { $gt: since } } : { userId };
  const projection = { _id: 0, userId: 0, syncedAt: 0, pristine: 0 };

  const [settingsDoc, ...lists] = await Promise.all([
    db.collection('user_settings').findOne(filter, { projection: { _id: 0 } }),
    ...SYNC_TABLES.map((table) =>
      db.collection(SYNC_COLLECTIONS[table]).find(filter, { projection }).toArray(),
    ),
  ]);

  const records = {} as Record<SyncTable, Document[]>;
  SYNC_TABLES.forEach((table, index) => {
    records[table] = lists[index];
  });

  let settings: SyncSettings | null = null;
  if (settingsDoc) {
    settings = {};
    for (const key of ['profile', 'nutritionGoals', 'bodyStatsGoals'] as const) {
      if (settingsDoc[key]) settings[key] = settingsDoc[key] as SyncRecord;
    }
    const splitVersion = storedSplitVersion(settingsDoc);
    if (splitVersion) {
      settings.split = {
        config: (settingsDoc.splitConfig as SyncRecord | undefined) ?? null,
        days: Array.isArray(settingsDoc.splitDays) ? (settingsDoc.splitDays as SyncRecord[]) : [],
        updatedAt: splitVersion,
      };
    }
  }

  return { settings, records };
}
