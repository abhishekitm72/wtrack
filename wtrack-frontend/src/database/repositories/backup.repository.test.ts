import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MIN_SPLIT_CYCLE_DAYS } from '../../constants/split.constants.ts';
import {
  addSetToExerciseSession,
  assignExercisesToDay,
  createBodyStat,
  createExercise,
  createFood,
  createWTrackDatabase,
  exportWTrackBackup,
  getAllBodyStats,
  getAllExercises,
  getAllFoods,
  getLocalDataSummary,
  importWTrackBackup,
  parseAndValidateWTrackBackup,
  resolveAndSyncTodayMealLog,
  resolveAndSyncTodaySession,
  setCycleLength,
  setCycleStartDate,
  type WTrackDatabase,
} from '../index.ts';

describe('backup.repository', () => {
  let sourceDb: WTrackDatabase;
  let targetDb: WTrackDatabase;

  beforeEach(() => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sourceDb = createWTrackDatabase(`wtrack-backup-src-${suffix}`);
    targetDb = createWTrackDatabase(`wtrack-backup-dst-${suffix}`);
  });

  afterEach(async () => {
    await sourceDb.delete();
    await targetDb.delete();
  });

  it('exports all local tables, validates JSON, and atomically restores into another database', async () => {
    const bench = await createExercise({ name: 'Incline Press', defaultSets: 4 }, sourceDb);
    const split = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, sourceDb);
    await setCycleStartDate('2026-12-01', sourceDb);
    await assignExercisesToDay(split.days[0].id, [bench.id], sourceDb);

    const workout = await resolveAndSyncTodaySession('2026-12-01', sourceDb);
    await addSetToExerciseSession(workout.exerciseSessions[0].id, sourceDb);

    await createFood(
      {
        name: 'Whey Isolate',
        servingSize: '1 scoop',
        calories: 120,
        proteinGrams: 25,
        carbsGrams: 2,
        fatGrams: 1,
      },
      sourceDb,
    );
    await resolveAndSyncTodayMealLog('2026-12-01', sourceDb);

    await createBodyStat(
      {
        date: '2026-12-01',
        bodyWeightKg: 74.2,
        waistCm: 80.5,
        note: 'Fasted morning',
      },
      sourceDb,
    );

    const backup = await exportWTrackBackup(sourceDb);
    const serialized = JSON.stringify(backup);

    const parsed = parseAndValidateWTrackBackup(serialized);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.summary.exercises).toBe(1);
    expect(parsed.summary.workoutSessions).toBe(1);
    expect(parsed.summary.workoutSets).toBe(1);
    expect(parsed.summary.foods).toBe(1);
    expect(parsed.summary.dailyMealLogs).toBe(1);
    expect(parsed.summary.bodyStats).toBe(1);

    // Seed targetDb with unrelated data to ensure import cleanly replaces it
    await createExercise({ name: 'Old Exercise', defaultSets: 3 }, targetDb);

    const restoredSummary = await importWTrackBackup(parsed.payload, targetDb);
    expect(restoredSummary).toEqual(parsed.summary);

    const restoredExercises = await getAllExercises(targetDb);
    expect(restoredExercises.map((e) => e.name)).toEqual(['Incline Press']);

    const restoredFoods = await getAllFoods(targetDb);
    expect(restoredFoods.map((f) => f.name)).toEqual(['Whey Isolate']);

    const restoredStats = await getAllBodyStats(targetDb);
    expect(restoredStats[0].bodyWeightKg).toBe(74.2);

    const localSummary = await getLocalDataSummary(targetDb);
    expect(localSummary).toEqual(parsed.summary);
  });

  it('rejects malformed or non-WTrack JSON payloads safely', () => {
    expect(parseAndValidateWTrackBackup('not-json').ok).toBe(false);
    expect(parseAndValidateWTrackBackup(JSON.stringify({ app: 'other' })).ok).toBe(false);
    expect(
      parseAndValidateWTrackBackup(
        JSON.stringify({ app: 'wtrack', backupVersion: 1, tables: {} }),
      ).ok,
    ).toBe(false);
  });
});
