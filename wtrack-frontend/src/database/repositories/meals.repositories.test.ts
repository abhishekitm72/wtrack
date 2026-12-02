import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MIN_SPLIT_CYCLE_DAYS } from '../../constants/split.constants.ts';
import {
  addExtraMealSlot,
  addFoodToDailySlot,
  addFoodToMealPlanSlot,
  addMealSlotToPlan,
  createFood,
  createMealPlanRecord,
  createWTrackDatabase,
  deleteExtraMealSlot,
  deleteFood,
  deleteMealPlanRecord,
  deleteMealSlotFromPlan,
  getAllFoods,
  getFoodUsageCount,
  getNutritionGoals,
  removeFoodFromDailySlot,
  reorderMealSlotsInPlan,
  resolveAndSyncTodayMealLog,
  saveNutritionGoals,
  setCycleLength,
  setCycleStartDate,
  setDayMealPlan,
  toggleDailySlotCompletion,
  updateFood,
  updateMealSlotInPlan,
  type WTrackDatabase,
} from '../index.ts';

function uniqueDbName(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

describe('Phase 4 Nutrition Repositories & Persistence', () => {
  let testDb: WTrackDatabase;
  let dbName: string;

  beforeEach(() => {
    dbName = uniqueDbName('wtrack-meals-repo');
    testDb = createWTrackDatabase(dbName);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('creates, edits, and deletes foods while cleaning meal plan templates and preserving logged history', async () => {
    const chicken = await createFood(
      {
        name: 'Chicken Breast',
        servingSize: '100 g',
        calories: 165,
        proteinGrams: 31,
        carbsGrams: 0,
        fatGrams: 3.6,
      },
      testDb,
    );

    const updated = await updateFood(chicken.id, { name: 'Grilled Chicken', calories: 170 }, testDb);
    expect(updated.name).toBe('Grilled Chicken');
    expect(updated.calories).toBe(170);

    const plan = await createMealPlanRecord('High Protein', testDb);
    const { slot: lunchSlot } = await addMealSlotToPlan(
      plan.id,
      { title: 'Midday Lunch', time: '13:00' },
      testDb,
    );
    await addFoodToMealPlanSlot(plan.id, lunchSlot.id, chicken.id, 2, testDb);
    expect(await getFoodUsageCount(chicken.id, testDb)).toBe(1);

    // Log chicken in an extra meal on today's log
    const today = await resolveAndSyncTodayMealLog('2026-06-15', testDb);
    const extraSlot = await addExtraMealSlot(today.log.id, 'Afternoon Meal', '16:00', testDb);
    await addFoodToDailySlot(extraSlot.id, chicken.id, 1, testDb);

    // Delete food from library -> removed from plan template, preserved as snapshot in daily log
    await deleteFood(chicken.id, testDb);
    expect(await getAllFoods(testDb)).toHaveLength(0);

    const refreshedToday = await resolveAndSyncTodayMealLog('2026-06-15', testDb);
    const refreshedExtra = refreshedToday.slots.find((s) => s.id === extraSlot.id)!;
    expect(refreshedExtra.items).toHaveLength(1);
    expect(refreshedExtra.items[0].foodName).toBe('Grilled Chicken');
  });

  it('creates dynamic timed meals, reorders/edits/deletes them, auto-syncs to Today, and persists across reload', async () => {
    const oats = await createFood(
      {
        name: 'Rolled Oats',
        servingSize: '100 g',
        calories: 380,
        proteinGrams: 13,
        carbsGrams: 67,
        fatGrams: 7,
      },
      testDb,
    );
    const whey = await createFood(
      {
        name: 'Whey Isolate',
        servingSize: '1 scoop',
        calories: 120,
        proteinGrams: 25,
        carbsGrams: 2,
        fatGrams: 1,
      },
      testDb,
    );

    const trainingPlan = await createMealPlanRecord('Training Day Meal', testDb);
    const { slot: meal1 } = await addMealSlotToPlan(
      trainingPlan.id,
      { title: 'Morning Fuel', time: '08:00' },
      testDb,
    );
    const { slot: meal2 } = await addMealSlotToPlan(
      trainingPlan.id,
      { title: 'Post Lift', time: '18:30' },
      testDb,
    );
    await updateMealSlotInPlan(trainingPlan.id, meal1.id, { time: '08:15' }, testDb);
    const reorderedPlan = await reorderMealSlotsInPlan(trainingPlan.id, [meal2.id, meal1.id], testDb);
    expect(reorderedPlan.slots.map((s) => s.title)).toEqual(['Post Lift', 'Morning Fuel']);
    await reorderMealSlotsInPlan(trainingPlan.id, [meal1.id, meal2.id], testDb);
    await addFoodToMealPlanSlot(trainingPlan.id, meal1.id, oats.id, 1, testDb);
    await deleteMealSlotFromPlan(trainingPlan.id, meal2.id, testDb);

    const restPlan = await createMealPlanRecord('Rest Day Meal', testDb);
    const { slot: restMeal } = await addMealSlotToPlan(
      restPlan.id,
      { title: 'Evening Shake', time: '20:00' },
      testDb,
    );
    await addFoodToMealPlanSlot(restPlan.id, restMeal.id, whey.id, 1, testDb);

    // Attach Training Day Meal to Split Day 1
    const split = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
    await setCycleStartDate('2026-06-15', testDb);
    await setDayMealPlan(split.days[0].id, trainingPlan.id, testDb);

    // First load resolves Training Day Meal's dynamic slot automatically
    const snap1 = await resolveAndSyncTodayMealLog('2026-06-15', testDb);
    expect(snap1.activeMealPlan?.name).toBe('Training Day Meal');
    expect(snap1.slots).toHaveLength(1);
    expect(snap1.slots[0].title).toBe('Morning Fuel');
    expect(snap1.slots[0].time).toBe('08:15');
    expect(snap1.slots[0].items.map((i) => i.foodName)).toEqual(['Rolled Oats']);

    // Reloading does NOT create duplicate daily logs or duplicate slots
    const snap2 = await resolveAndSyncTodayMealLog('2026-06-15', testDb);
    expect(await testDb.dailyMealLogs.count()).toBe(1);
    expect(snap2.slots).toHaveLength(1);

    // Add an Extra Meal and complete it
    const extra = await addExtraMealSlot(snap2.log.id, 'Post-Workout Shake', '19:15', testDb);
    const updatedExtra = await addFoodToDailySlot(extra.id, whey.id, 1, testDb);
    await toggleDailySlotCompletion(extra.id, true, testDb);

    // Update attached meal plan on split day to Rest Day Meal -> syncs new plan slots & preserves Extra Meal
    await setDayMealPlan(split.days[0].id, restPlan.id, testDb);
    const switched = await resolveAndSyncTodayMealLog('2026-06-15', testDb);
    expect(switched.activeMealPlan?.name).toBe('Rest Day Meal');
    expect(switched.slots.find((s) => s.title === 'Evening Shake')?.time).toBe('20:00');
    expect(switched.slots.find((s) => s.title === 'Evening Shake')?.items[0].foodName).toBe(
      'Whey Isolate',
    );
    expect(switched.slots.some((s) => s.id === extra.id && s.isCompleted)).toBe(true);

    // Save custom goals
    await saveNutritionGoals(
      { calories: 2500, proteinGrams: 180, carbsGrams: 260, fatGrams: 70 },
      testDb,
    );

    // Simulate reload by closing and reopening DB
    testDb.close();
    const reopened = createWTrackDatabase(dbName);
    testDb = reopened;

    const reloaded = await resolveAndSyncTodayMealLog('2026-06-15', reopened);
    expect(reloaded.activeMealPlan?.name).toBe('Rest Day Meal');
    expect(reloaded.goals.calories).toBe(2500);
    expect(reloaded.slots).toHaveLength(2);

    // Remove item from extra meal and delete extra meal
    await removeFoodFromDailySlot(extra.id, updatedExtra.items[0].id, reopened);
    await deleteExtraMealSlot(extra.id, reopened);

    // Deleting meal plan unlinks both splitDays and dailyMealLogs safely
    await deleteMealPlanRecord(restPlan.id, reopened);
    const finalSnap = await resolveAndSyncTodayMealLog('2026-06-15', reopened);
    expect(finalSnap.activeMealPlan).toBeNull();
    expect(finalSnap.slots).toHaveLength(0);
    expect((await getNutritionGoals(reopened)).proteinGrams).toBe(180);
  });
});
