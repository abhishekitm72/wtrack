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
    expect(Array.isArray(plan?.slots)).toBe(true);

    v3Db.close();
  });

  it('upgrades a v3 database to v4 preserving foods and enabling bodyStats storage', async () => {
    const dbName = `wtrack-v3-v4-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    createdDbNames.push(dbName);

    const v3Db = new Dexie(dbName);
    v3Db.version(3).stores({
      exercises: 'id, name, createdAt, updatedAt',
      splitDays: 'id, dayIndex, type, mealPlanId',
      splitConfig: 'id',
      mealPlans: 'id, name',
      workoutSessions: 'id, &date, splitDayId, isRestOverride',
      exerciseSessions: 'id, workoutSessionId, exerciseId, orderIndex, [workoutSessionId+orderIndex]',
      workoutSets: 'id, exerciseSessionId, setNumber, completedAt, [exerciseSessionId+setNumber]',
      foods: 'id, name, createdAt, updatedAt',
      nutritionGoals: 'id',
      dailyMealLogs: 'id, &date, mealPlanId',
      dailyMealSlots: 'id, dailyMealLogId, slotType, orderIndex, [dailyMealLogId+orderIndex]',
    });

    await v3Db.open();
    await v3Db.table('foods').add({
      id: 'food-1',
      name: 'Greek Yogurt',
      servingSize: '170g',
      calories: 100,
      proteinGrams: 17,
      carbsGrams: 6,
      fatGrams: 0,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
    v3Db.close();

    const v4Db = createWTrackDatabase(dbName);
    await v4Db.open();

    const preservedFood = await v4Db.foods.get('food-1');
    expect(preservedFood?.name).toBe('Greek Yogurt');

    await v4Db.bodyStats.add({
      id: 'bs-v4',
      date: '2026-12-01',
      bodyWeightKg: 74.2,
      bodyFatPercent: 15.2,
      neckCm: null,
      chestCm: null,
      bellyCm: null,
      waistCm: 80.5,
      hipCm: null,
      leftArmCm: null,
      rightArmCm: null,
      leftThighCm: null,
      rightThighCm: null,
      targetWeightKg: 72.0,
      note: 'Check-in',
      createdAt: '2026-12-01T07:00:00.000Z',
      updatedAt: '2026-12-01T07:00:00.000Z',
    });

    const loaded = await v4Db.bodyStats.get('bs-v4');
    expect(loaded?.bodyWeightKg).toBe(74.2);

    v4Db.close();
  });

  it('upgrades a v4 database to v5 preserving bodyStats and enabling profile, bodyStatsGoals, and appleIntegration tables', async () => {
    const dbName = `wtrack-v4-v5-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    createdDbNames.push(dbName);

    const v4Db = new Dexie(dbName);
    v4Db.version(4).stores({
      exercises: 'id, name, createdAt, updatedAt',
      splitDays: 'id, dayIndex, type, mealPlanId',
      splitConfig: 'id',
      mealPlans: 'id, name',
      workoutSessions: 'id, &date, splitDayId, isRestOverride',
      exerciseSessions: 'id, workoutSessionId, exerciseId, orderIndex, [workoutSessionId+orderIndex]',
      workoutSets: 'id, exerciseSessionId, setNumber, completedAt, [exerciseSessionId+setNumber]',
      foods: 'id, name, createdAt, updatedAt',
      nutritionGoals: 'id',
      dailyMealLogs: 'id, &date, mealPlanId',
      dailyMealSlots: 'id, dailyMealLogId, slotType, orderIndex, [dailyMealLogId+orderIndex]',
      bodyStats: 'id, date, createdAt',
    });

    await v4Db.open();
    await v4Db.table('bodyStats').add({
      id: 'bs-keep',
      date: '2026-12-01',
      bodyWeightKg: 75.0,
      bodyFatPercent: 16.0,
      neckCm: null,
      chestCm: null,
      bellyCm: null,
      waistCm: null,
      hipCm: null,
      leftArmCm: null,
      rightArmCm: null,
      leftThighCm: null,
      rightThighCm: null,
      targetWeightKg: 72.0,
      note: 'Pre-v5 check-in',
      createdAt: '2026-12-01T07:00:00.000Z',
      updatedAt: '2026-12-01T07:00:00.000Z',
    });
    v4Db.close();

    const v5Db = createWTrackDatabase(dbName);
    await v5Db.open();

    const preserved = await v5Db.bodyStats.get('bs-keep');
    expect(preserved?.bodyWeightKg).toBe(75.0);

    await v5Db.userProfile.put({
      id: 'active',
      name: 'Alex',
      age: 30,
      mobileNumber: '+1 555 0100',
      email: 'alex@example.com',
      updatedAt: '2026-12-02T00:00:00.000Z',
    });

    const loadedProfile = await v5Db.userProfile.get('active');
    expect(loadedProfile?.name).toBe('Alex');
    expect(loadedProfile?.age).toBe(30);

    v5Db.close();
  });

  it('upgrades a v5 database to v6 migrating legacy meal plan slots to dynamic user-named meals with time', async () => {
    const dbName = `wtrack-v5-v6-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    createdDbNames.push(dbName);

    const v5Db = new Dexie(dbName);
    v5Db.version(5).stores({
      exercises: 'id, name, createdAt, updatedAt',
      splitDays: 'id, dayIndex, type, mealPlanId',
      splitConfig: 'id',
      mealPlans: 'id, name',
      workoutSessions: 'id, &date, splitDayId, isRestOverride',
      exerciseSessions: 'id, workoutSessionId, exerciseId, orderIndex, [workoutSessionId+orderIndex]',
      workoutSets: 'id, exerciseSessionId, setNumber, completedAt, [exerciseSessionId+setNumber]',
      foods: 'id, name, createdAt, updatedAt',
      nutritionGoals: 'id',
      dailyMealLogs: 'id, &date, mealPlanId',
      dailyMealSlots: 'id, dailyMealLogId, slotType, orderIndex, [dailyMealLogId+orderIndex]',
      bodyStats: 'id, date, createdAt',
      userProfile: 'id',
      bodyStatsGoals: 'id',
      appleIntegration: 'id',
    });

    await v5Db.open();
    await v5Db.table('mealPlans').add({
      id: 'mp-v5',
      name: 'Legacy Plan',
      slots: [
        {
          slotType: 'pre-workout',
          items: [
            {
              id: 'item-1',
              foodId: 'food-1',
              foodName: 'Banana',
              servingSize: '1 medium',
              servings: 1,
              caloriesPerServing: 105,
              proteinPerServing: 1,
              carbsPerServing: 27,
              fatPerServing: 0,
              order: 0,
            },
          ],
        },
        { slotType: 'lunch', items: [] },
      ],
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
    v5Db.close();

    const v6Db = createWTrackDatabase(dbName);
    await v6Db.open();

    const migrated = await v6Db.mealPlans.get('mp-v5');
    expect(migrated?.slots).toHaveLength(1);
    expect(migrated?.slots[0].title).toBe('Pre Workout');
    expect(migrated?.slots[0].time).toBe('');
    expect(migrated?.slots[0].items[0].foodName).toBe('Banana');

    v6Db.close();
  });
});
