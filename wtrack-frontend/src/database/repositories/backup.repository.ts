import { db, type WTrackDatabase } from '../db.ts';
import type {
  BodyStatCheckIn,
  DailyMealLog,
  DailyMealSlot,
  Exercise,
  ExerciseSession,
  FoodItem,
  MealPlan,
  NutritionGoals,
  SplitConfig,
  SplitDay,
  WorkoutSession,
  WorkoutSet,
} from '../types.ts';

export const WTRACK_BACKUP_APP = 'wtrack' as const;
export const WTRACK_BACKUP_VERSION = 1 as const;
export const WTRACK_SCHEMA_VERSION = 4 as const;

export interface WTrackBackupTables {
  exercises: Exercise[];
  splitDays: SplitDay[];
  splitConfig: SplitConfig[];
  mealPlans: MealPlan[];
  workoutSessions: WorkoutSession[];
  exerciseSessions: ExerciseSession[];
  workoutSets: WorkoutSet[];
  foods: FoodItem[];
  nutritionGoals: NutritionGoals[];
  dailyMealLogs: DailyMealLog[];
  dailyMealSlots: DailyMealSlot[];
  bodyStats: BodyStatCheckIn[];
}

export interface WTrackBackupPayload {
  app: typeof WTRACK_BACKUP_APP;
  backupVersion: typeof WTRACK_BACKUP_VERSION;
  schemaVersion: number;
  exportedAt: string;
  tables: WTrackBackupTables;
}

export interface WTrackDataSummary {
  exercises: number;
  splitDays: number;
  workoutSessions: number;
  workoutSets: number;
  foods: number;
  mealPlans: number;
  dailyMealLogs: number;
  bodyStats: number;
}

export type BackupParseResult =
  | { ok: true; payload: WTrackBackupPayload; summary: WTrackDataSummary }
  | { ok: false; error: string };

const REQUIRED_TABLE_KEYS: readonly (keyof WTrackBackupTables)[] = [
  'exercises',
  'splitDays',
  'splitConfig',
  'mealPlans',
  'workoutSessions',
  'exerciseSessions',
  'workoutSets',
  'foods',
  'nutritionGoals',
  'dailyMealLogs',
  'dailyMealSlots',
  'bodyStats',
];

function summarizeTables(tables: WTrackBackupTables): WTrackDataSummary {
  return {
    exercises: tables.exercises.length,
    splitDays: tables.splitDays.length,
    workoutSessions: tables.workoutSessions.length,
    workoutSets: tables.workoutSets.length,
    foods: tables.foods.length,
    mealPlans: tables.mealPlans.length,
    dailyMealLogs: tables.dailyMealLogs.length,
    bodyStats: tables.bodyStats.length,
  };
}

export async function getLocalDataSummary(
  database: WTrackDatabase = db,
): Promise<WTrackDataSummary> {
  const [
    exercises,
    splitDays,
    workoutSessions,
    workoutSets,
    foods,
    mealPlans,
    dailyMealLogs,
    bodyStats,
  ] = await Promise.all([
    database.exercises.count(),
    database.splitDays.count(),
    database.workoutSessions.count(),
    database.workoutSets.count(),
    database.foods.count(),
    database.mealPlans.count(),
    database.dailyMealLogs.count(),
    database.bodyStats.count(),
  ]);

  return {
    exercises,
    splitDays,
    workoutSessions,
    workoutSets,
    foods,
    mealPlans,
    dailyMealLogs,
    bodyStats,
  };
}

/**
 * Exports all 12 Dexie tables in a single read-only transaction to a versioned JSON backup object.
 */
export async function exportWTrackBackup(
  database: WTrackDatabase = db,
): Promise<WTrackBackupPayload> {
  const tables = await database.transaction(
    'r',
    [
      database.exercises,
      database.splitDays,
      database.splitConfig,
      database.mealPlans,
      database.workoutSessions,
      database.exerciseSessions,
      database.workoutSets,
      database.foods,
      database.nutritionGoals,
      database.dailyMealLogs,
      database.dailyMealSlots,
      database.bodyStats,
    ],
    async (): Promise<WTrackBackupTables> => {
      const [
        exercises,
        splitDays,
        splitConfig,
        mealPlans,
        workoutSessions,
        exerciseSessions,
        workoutSets,
        foods,
        nutritionGoals,
        dailyMealLogs,
        dailyMealSlots,
        bodyStats,
      ] = await Promise.all([
        database.exercises.toArray(),
        database.splitDays.toArray(),
        database.splitConfig.toArray(),
        database.mealPlans.toArray(),
        database.workoutSessions.toArray(),
        database.exerciseSessions.toArray(),
        database.workoutSets.toArray(),
        database.foods.toArray(),
        database.nutritionGoals.toArray(),
        database.dailyMealLogs.toArray(),
        database.dailyMealSlots.toArray(),
        database.bodyStats.toArray(),
      ]);

      return {
        exercises,
        splitDays,
        splitConfig,
        mealPlans,
        workoutSessions,
        exerciseSessions,
        workoutSets,
        foods,
        nutritionGoals,
        dailyMealLogs,
        dailyMealSlots,
        bodyStats,
      };
    },
  );

  return {
    app: WTRACK_BACKUP_APP,
    backupVersion: WTRACK_BACKUP_VERSION,
    schemaVersion: WTRACK_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

/**
 * Parses and strictly validates a WTrack JSON backup string before any database write occurs.
 */
export function parseAndValidateWTrackBackup(rawJson: string): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Selected file is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Invalid backup file format.' };
  }

  const candidate = parsed as Partial<WTrackBackupPayload>;
  if (candidate.app !== WTRACK_BACKUP_APP) {
    return { ok: false, error: 'This file is not a WTrack backup.' };
  }

  if (candidate.backupVersion !== WTRACK_BACKUP_VERSION) {
    return { ok: false, error: 'Unsupported backup format version.' };
  }

  if (!candidate.tables || typeof candidate.tables !== 'object') {
    return { ok: false, error: 'Backup file is missing data tables.' };
  }

  const tablesRecord = candidate.tables as unknown as Record<string, unknown>;
  for (const key of REQUIRED_TABLE_KEYS) {
    const tableData = tablesRecord[key];
    if (!Array.isArray(tableData)) {
      return { ok: false, error: `Backup table "${key}" is missing or malformed.` };
    }
    for (const row of tableData) {
      if (!row || typeof row !== 'object' || typeof (row as { id?: unknown }).id !== 'string') {
        return { ok: false, error: `Backup table "${key}" contains an invalid record.` };
      }
    }
  }

  const validatedPayload: WTrackBackupPayload = {
    app: WTRACK_BACKUP_APP,
    backupVersion: WTRACK_BACKUP_VERSION,
    schemaVersion:
      typeof candidate.schemaVersion === 'number' ? candidate.schemaVersion : WTRACK_SCHEMA_VERSION,
    exportedAt:
      typeof candidate.exportedAt === 'string' ? candidate.exportedAt : new Date().toISOString(),
    tables: candidate.tables as WTrackBackupTables,
  };

  return {
    ok: true,
    payload: validatedPayload,
    summary: summarizeTables(validatedPayload.tables),
  };
}

/**
 * Atomically replaces all local WTrack tables with the validated backup payload.
 * Any failure inside the transaction rolls back automatically, leaving existing data intact.
 */
export async function importWTrackBackup(
  payload: WTrackBackupPayload,
  database: WTrackDatabase = db,
): Promise<WTrackDataSummary> {
  const { tables } = payload;

  await database.transaction(
    'rw',
    [
      database.exercises,
      database.splitDays,
      database.splitConfig,
      database.mealPlans,
      database.workoutSessions,
      database.exerciseSessions,
      database.workoutSets,
      database.foods,
      database.nutritionGoals,
      database.dailyMealLogs,
      database.dailyMealSlots,
      database.bodyStats,
    ],
    async () => {
      await Promise.all([
        database.exercises.clear(),
        database.splitDays.clear(),
        database.splitConfig.clear(),
        database.mealPlans.clear(),
        database.workoutSessions.clear(),
        database.exerciseSessions.clear(),
        database.workoutSets.clear(),
        database.foods.clear(),
        database.nutritionGoals.clear(),
        database.dailyMealLogs.clear(),
        database.dailyMealSlots.clear(),
        database.bodyStats.clear(),
      ]);

      if (tables.exercises.length > 0) await database.exercises.bulkAdd(tables.exercises);
      if (tables.splitDays.length > 0) await database.splitDays.bulkAdd(tables.splitDays);
      if (tables.splitConfig.length > 0) await database.splitConfig.bulkAdd(tables.splitConfig);
      if (tables.mealPlans.length > 0) await database.mealPlans.bulkAdd(tables.mealPlans);
      if (tables.workoutSessions.length > 0) {
        await database.workoutSessions.bulkAdd(tables.workoutSessions);
      }
      if (tables.exerciseSessions.length > 0) {
        await database.exerciseSessions.bulkAdd(tables.exerciseSessions);
      }
      if (tables.workoutSets.length > 0) await database.workoutSets.bulkAdd(tables.workoutSets);
      if (tables.foods.length > 0) await database.foods.bulkAdd(tables.foods);
      if (tables.nutritionGoals.length > 0) {
        await database.nutritionGoals.bulkAdd(tables.nutritionGoals);
      }
      if (tables.dailyMealLogs.length > 0) {
        await database.dailyMealLogs.bulkAdd(tables.dailyMealLogs);
      }
      if (tables.dailyMealSlots.length > 0) {
        await database.dailyMealSlots.bulkAdd(tables.dailyMealSlots);
      }
      if (tables.bodyStats.length > 0) await database.bodyStats.bulkAdd(tables.bodyStats);
    },
  );

  return summarizeTables(tables);
}
