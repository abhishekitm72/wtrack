import type { Db, Document } from 'mongodb';
import { upsertRecords } from './syncStore.js';
import { sanitizeRecord, type SyncRecord, type SyncTable } from './syncValidation.js';

/**
 * Sync schema versions, stored per user on the `users` document:
 * 1. Workouts and meal logs stored as one nested document per day (`workout_logs`, `meal_logs`),
 *    with random ids per device, and downloads filtered by the device-written `updatedAt`.
 * 2. Every record stored on its own (`workout_sessions`, `exercise_sessions`, `workout_sets`,
 *    `daily_meal_logs`, `daily_meal_slots`), a day's workout and meal log have an id derived from
 *    the date, and every write carries a server `syncedAt`.
 */
export const CURRENT_SYNC_SCHEMA = 2;

export function workoutSessionIdForDate(date: string): string {
  return `ws-${date}`;
}

export function dailyMealLogIdForDate(date: string): string {
  return `ml-${date}`;
}

function collect(target: SyncRecord[], raw: unknown, table: string): void {
  try {
    target.push(sanitizeRecord(raw, table));
  } catch (err) {
    console.warn(`[sync-migration] skipped an invalid ${table} record`, err);
  }
}

function without(doc: Document, ...fields: string[]): Document {
  const copy = { ...doc };
  for (const field of fields) delete copy[field];
  return copy;
}

/**
 * Moves a user's schema-1 data to schema 2 the first time they sync after the update. Safe to run
 * again: writes keep whichever copy is newer, and the user is marked migrated only at the end.
 */
export async function migrateLegacySyncData(db: Db, userId: string): Promise<void> {
  const users = db.collection('users');
  const user = await users.findOne({ userId }, { projection: { syncSchemaVersion: 1 } });
  if (!user || (user.syncSchemaVersion ?? 1) >= CURRENT_SYNC_SCHEMA) return;

  const syncedAt = new Date().toISOString();
  const [workoutLogs, mealLogs] = await Promise.all([
    db.collection('workout_logs').find({ userId }).toArray(),
    db.collection('meal_logs').find({ userId }).toArray(),
  ]);

  const out: Record<
    'workoutSessions' | 'exerciseSessions' | 'workoutSets' | 'dailyMealLogs' | 'dailyMealSlots',
    SyncRecord[]
  > = {
    workoutSessions: [],
    exerciseSessions: [],
    workoutSets: [],
    dailyMealLogs: [],
    dailyMealSlots: [],
  };

  for (const log of workoutLogs) {
    if (typeof log.date !== 'string') continue;
    const sessionId = workoutSessionIdForDate(log.date);
    collect(out.workoutSessions, { ...without(log, 'exerciseSessions'), id: sessionId }, 'workoutSessions');
    const exerciseSessions = Array.isArray(log.exerciseSessions) ? (log.exerciseSessions as Document[]) : [];
    for (const exerciseSession of exerciseSessions) {
      collect(
        out.exerciseSessions,
        { ...without(exerciseSession, 'sets'), workoutSessionId: sessionId },
        'exerciseSessions',
      );
      const sets = Array.isArray(exerciseSession.sets) ? (exerciseSession.sets as Document[]) : [];
      for (const set of sets) collect(out.workoutSets, set, 'workoutSets');
    }
  }

  for (const log of mealLogs) {
    if (typeof log.date !== 'string') continue;
    const logId = dailyMealLogIdForDate(log.date);
    collect(out.dailyMealLogs, { ...without(log, 'slots'), id: logId }, 'dailyMealLogs');
    const slots = Array.isArray(log.slots) ? (log.slots as Document[]) : [];
    for (const slot of slots) {
      collect(out.dailyMealSlots, { ...slot, dailyMealLogId: logId }, 'dailyMealSlots');
    }
  }

  await Promise.all(
    (Object.keys(out) as Array<keyof typeof out & SyncTable>).map((table) =>
      upsertRecords(db, table, userId, out[table], syncedAt),
    ),
  );

  // Schema-1 records have no syncedAt: stamp them so "changed since" downloads include them.
  const unstamped = { userId, syncedAt: { $exists: false } };
  await Promise.all([
    ...['exercises', 'foods', 'meals', 'body_stats', 'user_settings'].map((name) =>
      db.collection(name).updateMany(unstamped, { $set: { syncedAt } }),
    ),
  ]);

  await users.updateOne({ userId }, { $set: { syncSchemaVersion: CURRENT_SYNC_SCHEMA } });
}
