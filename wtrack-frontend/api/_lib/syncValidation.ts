/** The record tables the client syncs, named as in the client's IndexedDB, with their collection. */
export const SYNC_COLLECTIONS = {
  exercises: 'exercises',
  foods: 'foods',
  meals: 'meals',
  bodyStats: 'body_stats',
  workoutSessions: 'workout_sessions',
  exerciseSessions: 'exercise_sessions',
  workoutSets: 'workout_sets',
  dailyMealLogs: 'daily_meal_logs',
  dailyMealSlots: 'daily_meal_slots',
} as const;

export type SyncTable = keyof typeof SYNC_COLLECTIONS;
export const SYNC_TABLES = Object.keys(SYNC_COLLECTIONS) as SyncTable[];

/** A synced record: any fields the client stores, plus the ones sync relies on. */
export interface SyncRecord {
  id: string;
  updatedAt: string;
  createdAt?: string;
  [field: string]: unknown;
}

export interface SyncDeletion {
  table: SyncTable;
  id: string;
  deletedAt: string;
}

export interface SplitSettings {
  config: SyncRecord | null;
  days: SyncRecord[];
  updatedAt: string;
}

export interface SyncSettings {
  profile?: SyncRecord;
  nutritionGoals?: SyncRecord;
  bodyStatsGoals?: SyncRecord;
  split?: SplitSettings;
}

export interface SyncPushBody {
  settings: SyncSettings;
  records: Partial<Record<SyncTable, SyncRecord[]>>;
  deletions: SyncDeletion[];
}

export class SyncValidationError extends Error {}

const ISO_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const MAX_RECORDS_PER_TABLE = 5000;
const MAX_DELETIONS = 5000;
const MAX_SPLIT_DAYS = 31;
const MAX_ID_LENGTH = 128;
const MAX_STRING_LENGTH = 10_000;
const MAX_ARRAY_LENGTH = 1000;
const MAX_DEPTH = 6;
/** Fields only the server writes; a client cannot set them. */
const SERVER_FIELDS = ['_id', 'userId', 'deleted', 'pristine', 'syncedAt'];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isIsoTimestamp(value: unknown): value is string {
  return typeof value === 'string' && ISO_TIMESTAMP.test(value);
}

/** Accepts any parseable date and returns it in the one format sync compares (`toISOString`). */
function normalizeTimestamp(value: unknown, path: string): string {
  if (isIsoTimestamp(value)) return value;
  if (typeof value === 'string') {
    const time = Date.parse(value);
    if (!Number.isNaN(time)) return new Date(time).toISOString();
  }
  throw new SyncValidationError(`${path} must be a timestamp.`);
}

/** Rejects MongoDB operator keys (`$set`, `a.b`) and oversized or deeply nested values. */
function assertSafeValue(value: unknown, path: string, depth: number): void {
  if (depth > MAX_DEPTH) {
    throw new SyncValidationError(`${path} is nested too deeply.`);
  }
  if (Array.isArray(value)) {
    if (value.length > MAX_ARRAY_LENGTH) throw new SyncValidationError(`${path} is too long.`);
    value.forEach((item, index) => assertSafeValue(item, `${path}[${index}]`, depth + 1));
    return;
  }
  if (isPlainObject(value)) {
    for (const [key, item] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.') || key === '__proto__') {
        throw new SyncValidationError(`${path} has an invalid field name.`);
      }
      assertSafeValue(item, `${path}.${key}`, depth + 1);
    }
    return;
  }
  if (typeof value === 'string' && value.length > MAX_STRING_LENGTH) {
    throw new SyncValidationError(`${path} is too long.`);
  }
}

export function sanitizeRecord(raw: unknown, path: string): SyncRecord {
  if (!isPlainObject(raw)) {
    throw new SyncValidationError(`${path} must be an object.`);
  }
  assertSafeValue(raw, path, 0);
  const record: Record<string, unknown> = { ...raw };
  for (const field of SERVER_FIELDS) delete record[field];

  if (typeof record.id !== 'string' || !record.id || record.id.length > MAX_ID_LENGTH) {
    throw new SyncValidationError(`${path}.id must be a non-empty string.`);
  }
  record.updatedAt = normalizeTimestamp(record.updatedAt, `${path}.updatedAt`);
  if (record.createdAt !== undefined) {
    record.createdAt = normalizeTimestamp(record.createdAt, `${path}.createdAt`);
  }
  return record as SyncRecord;
}

function sanitizeList(raw: unknown, path: string, max: number): SyncRecord[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new SyncValidationError(`${path} must be a list.`);
  if (raw.length > max) throw new SyncValidationError(`${path} has too many items.`);
  return raw.map((item, index) => sanitizeRecord(item, `${path}[${index}]`));
}

function sanitizeSettings(raw: unknown): SyncSettings {
  if (raw === undefined || raw === null) return {};
  if (!isPlainObject(raw)) throw new SyncValidationError('settings must be an object.');
  const settings: SyncSettings = {};
  for (const key of ['profile', 'nutritionGoals', 'bodyStatsGoals'] as const) {
    if (raw[key] !== undefined && raw[key] !== null) {
      settings[key] = sanitizeRecord(raw[key], `settings.${key}`);
    }
  }
  if (raw.split !== undefined && raw.split !== null) {
    if (!isPlainObject(raw.split)) throw new SyncValidationError('settings.split must be an object.');
    settings.split = {
      config:
        raw.split.config === undefined || raw.split.config === null
          ? null
          : sanitizeRecord(raw.split.config, 'settings.split.config'),
      days: sanitizeList(raw.split.days, 'settings.split.days', MAX_SPLIT_DAYS),
      updatedAt: normalizeTimestamp(raw.split.updatedAt, 'settings.split.updatedAt'),
    };
  }
  return settings;
}

function sanitizeDeletions(raw: unknown): SyncDeletion[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new SyncValidationError('deletions must be a list.');
  if (raw.length > MAX_DELETIONS) throw new SyncValidationError('deletions has too many items.');
  return raw.map((item, index) => {
    const path = `deletions[${index}]`;
    if (!isPlainObject(item)) throw new SyncValidationError(`${path} must be an object.`);
    if (typeof item.table !== 'string' || !(item.table in SYNC_COLLECTIONS)) {
      throw new SyncValidationError(`${path}.table is not a synced table.`);
    }
    if (typeof item.id !== 'string' || !item.id || item.id.length > MAX_ID_LENGTH) {
      throw new SyncValidationError(`${path}.id must be a non-empty string.`);
    }
    return {
      table: item.table as SyncTable,
      id: item.id,
      deletedAt: normalizeTimestamp(item.deletedAt, `${path}.deletedAt`),
    };
  });
}

/** Validates a sync upload. Throws `SyncValidationError` with a message safe to show the client. */
export function parsePushBody(body: unknown): SyncPushBody {
  if (!isPlainObject(body)) throw new SyncValidationError('Request body must be a JSON object.');
  const rawRecords = body.records ?? {};
  if (!isPlainObject(rawRecords)) throw new SyncValidationError('records must be an object.');

  const records: Partial<Record<SyncTable, SyncRecord[]>> = {};
  for (const table of SYNC_TABLES) {
    const list = sanitizeList(rawRecords[table], `records.${table}`, MAX_RECORDS_PER_TABLE);
    if (list.length > 0) records[table] = list;
  }

  return {
    settings: sanitizeSettings(body.settings),
    records,
    deletions: sanitizeDeletions(body.deletions),
  };
}
