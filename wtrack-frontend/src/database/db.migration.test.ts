import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { ACTIVE_SPLIT_CONFIG_ID } from '../constants/split.constants.ts';
import { createWTrackDatabase, getAllExercises, getSplitState } from './index.ts';

describe('Dexie v1 -> v2 Schema Migration', () => {
  const createdDbNames: string[] = [];

  afterEach(async () => {
    for (const name of createdDbNames.splice(0)) {
      await Dexie.delete(name);
    }
  });

  it('preserves Phase 2 data and backfills splitConfig.cycleStartDate when upgrading from v1 to v2', async () => {
    const dbName = `wtrack-migration-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    createdDbNames.push(dbName);

    // 1. Create a real Phase 2 (version 1) database with no cycleStartDate field
    const legacyDb = new Dexie(dbName);
    legacyDb.version(1).stores({
      exercises: 'id, name, createdAt, updatedAt',
      splitDays: 'id, dayIndex, type, mealPlanId',
      splitConfig: 'id',
      mealPlans: 'id, name',
    });

    await legacyDb.open();
    await legacyDb.table('exercises').add({
      id: 'ex-1',
      name: 'Incline Bench Press',
      notes: '30 degree bench',
      defaultSets: 4,
      createdAt: '2026-05-10T08:00:00.000Z',
      updatedAt: '2026-05-10T08:00:00.000Z',
    });
    await legacyDb.table('mealPlans').add({
      id: 'mp-1',
      name: 'Training Day Meal',
      createdAt: '2026-05-10T08:00:00.000Z',
      updatedAt: '2026-05-10T08:00:00.000Z',
    });
    await legacyDb.table('splitDays').add({
      id: 'day-1',
      dayIndex: 0,
      name: 'Chest + Shoulders',
      type: 'workout',
      exercises: [{ id: 'assign-1', exerciseId: 'ex-1', sets: 4, order: 0 }],
      mealPlanId: 'mp-1',
      updatedAt: '2026-05-10T08:00:00.000Z',
    });
    await legacyDb.table('splitConfig').add({
      id: ACTIVE_SPLIT_CONFIG_ID,
      cycleLength: 1,
      updatedAt: '2026-05-10T08:00:00.000Z',
    });
    legacyDb.close();

    // 2. Reopen with Phase 3 (version 2) WTrackDatabase
    const upgradedDb = createWTrackDatabase(dbName);
    await upgradedDb.open();

    const exercises = await getAllExercises(upgradedDb);
    expect(exercises).toHaveLength(1);
    expect(exercises[0].name).toBe('Incline Bench Press');

    const splitState = await getSplitState(upgradedDb);
    expect(splitState.cycleLength).toBe(1);
    expect(splitState.days[0].name).toBe('Chest + Shoulders');
    expect(splitState.days[0].mealPlanId).toBe('mp-1');
    expect(splitState.cycleStartDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    // 3. Verify unique &date constraint on v2 workoutSessions table
    const now = new Date().toISOString();
    await upgradedDb.workoutSessions.add({
      id: 'ws-1',
      date: '2026-05-10',
      workoutName: 'Chest + Shoulders',
      weekdayIndex: 0,
      splitDayId: 'day-1',
      cycleDayIndex: 0,
      isManualRoutineOverride: false,
      isRestOverride: false,
      createdAt: now,
      updatedAt: now,
    });

    await expect(
      upgradedDb.workoutSessions.add({
        id: 'ws-duplicate',
        date: '2026-05-10',
        workoutName: 'Duplicate',
        weekdayIndex: 0,
        splitDayId: 'day-1',
        cycleDayIndex: 0,
        isManualRoutineOverride: false,
        isRestOverride: false,
        createdAt: now,
        updatedAt: now,
      }),
    ).rejects.toThrow();

    upgradedDb.close();
  });

  it('upgrades a v2 database to v3 preserving workouts and backfilling mealPlan.slots', async () => {
    const dbName = `wtrack-v2-v3-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    createdDbNames.push(dbName);

    const v2Db = new Dexie(dbName);
    v2Db.version(2).stores({
      exercises: 'id, name, createdAt, updatedAt',
      splitDays: 'id, dayIndex, type, mealPlanId',
      splitConfig: 'id',
      mealPlans: 'id, name',
      workoutSessions: 'id, &date, splitDayId, isRestOverride',
      exerciseSessions: 'id, workoutSessionId, exerciseId, orderIndex, [workoutSessionId+orderIndex]',
      workoutSets: 'id, exerciseSessionId, setNumber, completedAt, [exerciseSessionId+setNumber]',
    });

    await v2Db.open();
    await v2Db.table('mealPlans').add({
      id: 'mp-legacy',
      name: 'Working day Meal',
      createdAt: '2026-06-01T00:00:00.000Z',
      updatedAt: '2026-06-01T00:00:00.000Z',
    });
    v2Db.close();

    const v3Db = createWTrackDatabase(dbName);
    await v3Db.open();

    const plan = await v3Db.mealPlans.get('mp-legacy');
    expect(plan?.name).toBe('Working day Meal');
    expect(plan?.slots).toHaveLength(4);
    expect(plan?.slots.map((s) => s.slotType)).toEqual(['breakfast', 'lunch', 'dinner', 'snacks']);

    v3Db.close();
  });
});
