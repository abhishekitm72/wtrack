import type { Table } from 'dexie';
import {
  clearSentSyncDeletions,
  db,
  getPendingSyncDeletions,
  type BodyStatsGoals,
  type NutritionGoals,
  type SplitConfig,
  type SplitDay,
  type SyncTable,
  type UserProfile,
  type WTrackDatabase,
} from '../database/index.ts';

/*
 * Cloud sync, one record at a time.
 *
 * Upload: every record changed since the last upload *started* (device clock), plus pending
 * deletions. Download: every record the server stored since the last download (server clock,
 * returned by the server as `cursor`). Both sides resolve the same record changed in two places
 * with the same rules (see api/_lib/syncStore.ts):
 * - the copy with the newer `updatedAt` wins;
 * - a record nobody has edited yet (`updatedAt === createdAt`) gives way to any other copy;
 * - deletions arrive as `deleted: true` and lose to edits made after them.
 */

const PULL_CURSOR_KEY = 'wtrack-sync-pull-cursor';
const PUSH_CURSOR_KEY = 'wtrack-sync-push-cursor';
const LAST_SYNCED_KEY = 'wtrack-sync-completed-at';
const LOCAL_OWNER_KEY = 'wtrack-local-owner';
/** Written by the previous sync design; when present, this device does one full sync. */
const LEGACY_SYNC_KEY = 'wtrack-sync-last-at';

/** Ordered so that a day's workout and meal log are applied before their children. */
const SYNC_TABLES: SyncTable[] = [
  'exercises',
  'foods',
  'meals',
  'bodyStats',
  'workoutSessions',
  'exerciseSessions',
  'workoutSets',
  'dailyMealLogs',
  'dailyMealSlots',
];

interface SyncableRecord {
  id: string;
  updatedAt: string;
  createdAt?: string;
}

type CloudRecord = SyncableRecord & { deleted?: boolean; [field: string]: unknown };

interface SplitSettings {
  config: SplitConfig | null;
  days: SplitDay[];
  updatedAt: string;
}

interface CloudSettings {
  profile?: UserProfile;
  nutritionGoals?: NutritionGoals;
  bodyStatsGoals?: BodyStatsGoals;
  split?: SplitSettings;
}

interface PullResponse {
  cursor: string;
  settings: CloudSettings | null;
  records: Partial<Record<SyncTable, CloudRecord[]>>;
}

/** A failed sync. `status` is the HTTP status, or 0 when the server could not be reached. */
export class SyncError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'SyncError';
    this.status = status;
  }
}

function readKey(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeKey(key: string, value: string | null): void {
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage errors
  }
}

/** Device time of the last successful sync, or null if this device has not synced. */
export function getLastSyncTimestamp(): string | null {
  return readKey(LAST_SYNCED_KEY);
}

function resetSyncState(): void {
  for (const key of [PULL_CURSOR_KEY, PUSH_CURSOR_KEY, LAST_SYNCED_KEY, LEGACY_SYNC_KEY]) {
    writeKey(key, null);
  }
}

function syncTable(database: WTrackDatabase, table: SyncTable): Table<SyncableRecord, string> {
  return database.table(table) as Table<SyncableRecord, string>;
}

function isPristine(record: SyncableRecord): boolean {
  return typeof record.createdAt === 'string' && record.createdAt === record.updatedAt;
}

/** Whether a downloaded copy (or deletion) replaces the local one. Same rules as the server. */
function incomingWins(local: SyncableRecord, incoming: SyncableRecord): boolean {
  if (isPristine(local)) return true;
  if (isPristine(incoming)) return false;
  return incoming.updatedAt >= local.updatedAt;
}

function latest(...timestamps: Array<string | undefined>): string | undefined {
  const valid = timestamps.filter((t): t is string => Boolean(t));
  return valid.length > 0 ? valid.sort().at(-1) : undefined;
}

export async function clearLocalDatabase(database: WTrackDatabase = db): Promise<void> {
  await database.transaction('rw', database.tables, async () => {
    await Promise.all(database.tables.map((table) => table.clear()));
  });
  resetSyncState();
  writeKey(LOCAL_OWNER_KEY, null);
}

/**
 * Call before showing or syncing a signed-in user's data. Local data belongs to the account that
 * last used it on this device; if a different account signs in, that data is cleared first so it
 * is neither shown to nor uploaded into the new account.
 */
export async function prepareLocalDataFor(userId: string, database: WTrackDatabase = db) {
  const owner = readKey(LOCAL_OWNER_KEY);
  if (owner && owner !== userId) {
    await clearLocalDatabase(database);
  }
  writeKey(LOCAL_OWNER_KEY, userId);
}

async function buildPush(pushCursor: string | null, database: WTrackDatabase) {
  const changed = (record: { updatedAt?: string; createdAt?: string } | undefined) =>
    Boolean(record) &&
    (!pushCursor ||
      (record!.updatedAt ?? '') >= pushCursor ||
      (record!.createdAt ?? '') >= pushCursor);

  const lists = await Promise.all(SYNC_TABLES.map((table) => syncTable(database, table).toArray()));
  const records: Partial<Record<SyncTable, SyncableRecord[]>> = {};
  let recordCount = 0;
  SYNC_TABLES.forEach((table, index) => {
    const changedRecords = lists[index].filter(changed);
    if (changedRecords.length > 0) {
      records[table] = changedRecords;
      recordCount += changedRecords.length;
    }
  });

  const [[profile], [nutritionGoals], [bodyStatsGoals], [splitConfig], splitDays] =
    await Promise.all([
      database.userProfile.toArray(),
      database.nutritionGoals.toArray(),
      database.bodyStatsGoals.toArray(),
      database.splitConfig.toArray(),
      database.splitDays.toArray(),
    ]);
  const settings: CloudSettings = {};
  // The starter-library marker is set without touching the profile's `updatedAt`, so it never
  // undoes a profile edit made on another device; the server keeps it whichever copy wins.
  const starterAddedAt = profile?.starterLibraryAddedAt;
  if (changed(profile) || (starterAddedAt && changed({ updatedAt: starterAddedAt }))) {
    settings.profile = profile;
  }
  if (changed(nutritionGoals)) settings.nutritionGoals = nutritionGoals;
  if (changed(bodyStatsGoals)) settings.bodyStatsGoals = bodyStatsGoals;
  const splitVersion = latest(splitConfig?.updatedAt, ...splitDays.map((day) => day.updatedAt));
  if (splitVersion && changed({ updatedAt: splitVersion })) {
    settings.split = { config: splitConfig ?? null, days: splitDays, updatedAt: splitVersion };
  }

  // A deletion whose record exists again (re-created with the same id) is dropped, not sent
  const pending = await getPendingSyncDeletions(database);
  const stillDeleted = await Promise.all(
    pending.map(async (deletion) => !(await syncTable(database, deletion.table).get(deletion.id))),
  );
  const deletions = pending
    .filter((_, index) => stillDeleted[index])
    .map(({ table, id, deletedAt }) => ({ table, id, deletedAt }));

  return {
    body: { settings, records, deletions },
    hasChanges: recordCount > 0 || Object.keys(settings).length > 0 || deletions.length > 0,
    examinedDeletions: pending,
  };
}

/**
 * A day's workout and meal log allow one record per date. A device can still hold a day under a
 * random id from before those ids were derived from the date; move its children to the
 * downloaded record and drop it, rather than fail the whole download on the unique date index.
 */
async function replaceSameDayRecord(
  database: WTrackDatabase,
  table: 'workoutSessions' | 'dailyMealLogs',
  incoming: CloudRecord,
): Promise<void> {
  const date = String(incoming.date);
  const now = new Date().toISOString();
  if (table === 'workoutSessions') {
    const other = await database.workoutSessions.where('date').equals(date).first();
    if (!other || other.id === incoming.id) return;
    await database.exerciseSessions
      .where('workoutSessionId')
      .equals(other.id)
      .modify({ workoutSessionId: incoming.id, updatedAt: now });
    await database.workoutSessions.delete(other.id);
  } else {
    const other = await database.dailyMealLogs.where('date').equals(date).first();
    if (!other || other.id === incoming.id) return;
    await database.dailyMealSlots
      .where('dailyMealLogId')
      .equals(other.id)
      .modify({ dailyMealLogId: incoming.id, updatedAt: now });
    await database.dailyMealLogs.delete(other.id);
  }
}

async function applyRecord(database: WTrackDatabase, table: SyncTable, record: CloudRecord) {
  const store = syncTable(database, table);
  const local = await store.get(record.id);

  if (record.deleted) {
    if (local && incomingWins(local, record)) await store.delete(record.id);
    return;
  }

  const { deleted: _deleted, ...clean } = record;
  if (local && !incomingWins(local, clean)) return;
  if (!local && (table === 'workoutSessions' || table === 'dailyMealLogs')) {
    await replaceSameDayRecord(database, table, clean);
  }
  await store.put(clean);
}

async function applySettings(database: WTrackDatabase, settings: CloudSettings | null) {
  if (!settings) return;
  const newer = (incoming: { updatedAt: string }, local?: { updatedAt: string }) =>
    !local || incoming.updatedAt >= local.updatedAt;

  if (settings.profile) {
    const [local] = await database.userProfile.toArray();
    if (newer(settings.profile, local)) await database.userProfile.put(settings.profile);
  }
  if (settings.nutritionGoals) {
    const [local] = await database.nutritionGoals.toArray();
    if (newer(settings.nutritionGoals, local)) {
      await database.nutritionGoals.put(settings.nutritionGoals);
    }
  }
  if (settings.bodyStatsGoals) {
    const [local] = await database.bodyStatsGoals.toArray();
    if (newer(settings.bodyStatsGoals, local)) {
      await database.bodyStatsGoals.put(settings.bodyStatsGoals);
    }
  }
  if (settings.split) {
    const [[config], days] = await Promise.all([
      database.splitConfig.toArray(),
      database.splitDays.toArray(),
    ]);
    const localVersion = latest(config?.updatedAt, ...days.map((day) => day.updatedAt));
    if (!localVersion || settings.split.updatedAt >= localVersion) {
      if (settings.split.config) await database.splitConfig.put(settings.split.config);
      await database.splitDays.clear();
      if (settings.split.days.length > 0) await database.splitDays.bulkPut(settings.split.days);
    }
  }
}

async function applyPull(delta: PullResponse, database: WTrackDatabase): Promise<void> {
  await database.transaction(
    'rw',
    [
      ...SYNC_TABLES.map((table) => database.table(table)),
      database.userProfile,
      database.nutritionGoals,
      database.bodyStatsGoals,
      database.splitConfig,
      database.splitDays,
    ],
    async () => {
      for (const table of SYNC_TABLES) {
        for (const record of delta.records?.[table] ?? []) {
          await applyRecord(database, table, record);
        }
      }
      await applySettings(database, delta.settings);
    },
  );
}

async function requestJson<T>(url: string, init: RequestInit, fallbackMessage: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, credentials: 'include' });
  } catch {
    throw new SyncError('Could not reach the server. Check your connection.', 0);
  }
  const body = (await res.json().catch(() => null)) as (T & { error?: unknown }) | null;
  if (!res.ok || body === null) {
    const message = body && typeof body.error === 'string' ? body.error : fallbackMessage;
    throw new SyncError(message, res.status);
  }
  return body;
}

/** Uploads local changes, then downloads changes from the cloud. Returns the completion time. */
export async function syncWithCloud(database: WTrackDatabase = db): Promise<string> {
  if (readKey(LEGACY_SYNC_KEY) !== null) {
    resetSyncState();
  }

  // Taken before reading, so an edit made while this sync runs is included in the next one
  const pushStartedAt = new Date().toISOString();
  const { body, hasChanges, examinedDeletions } = await buildPush(
    readKey(PUSH_CURSOR_KEY),
    database,
  );
  if (hasChanges) {
    await requestJson(
      '/api/sync',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
      'Could not upload your changes.',
    );
  }
  await clearSentSyncDeletions(examinedDeletions, database);
  writeKey(PUSH_CURSOR_KEY, pushStartedAt);

  const pullCursor = readKey(PULL_CURSOR_KEY);
  const delta = await requestJson<PullResponse>(
    pullCursor ? `/api/sync?since=${encodeURIComponent(pullCursor)}` : '/api/sync',
    { method: 'GET' },
    'Could not download changes.',
  );
  await applyPull(delta, database);
  writeKey(PULL_CURSOR_KEY, delta.cursor);

  const completedAt = new Date().toISOString();
  writeKey(LAST_SYNCED_KEY, completedAt);
  return completedAt;
}
