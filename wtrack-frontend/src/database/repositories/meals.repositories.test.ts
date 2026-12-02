import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { STANDARD_MEAL_SLOTS } from '../../constants/nutrition.constants.ts';
import { MIN_SPLIT_CYCLE_DAYS } from '../../constants/split.constants.ts';
import {
  addExtraMealSlot,
  addFoodToDailySlot,
  addFoodToMealPlanSlot,
  createFood,
  createMealPlanRecord,
  createWTrackDatabase,
  deleteExtraMealSlot,
  deleteFood,
  deleteMealPlanRecord,
  getAllFoods,
  getFoodUsageCount,
  getNutritionGoals,
  removeFoodFromDailySlot,
  resolveAndSyncTodayMealLog,
  saveNutritionGoals,
  selectMealPlanForToday,
  setCycleLength,
  setCycleStartDate,
  setDayMealPlan,
  toggleDailySlotCompletion,
  updateDailySlotFoodServings,
  updateFood,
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
    await addFoodToMealPlanSlot(plan.id, 'lunch', chicken.id, 2, testDb);
    expect(await getFoodUsageCount(chicken.id, testDb)).toBe(1);

    // Log chicken in today's lunch
    const today = await resolveAndSyncTodayMealLog('2026-06-15', testDb);
    const lunchSlot = today.slots.find((s) => s.slotType === 'lunch')!;
    await addFoodToDailySlot(lunchSlot.id, chicken.id, 1, testDb);

    // Delete food from library -> removed from plan template, preserved as snapshot in daily log
    await deleteFood(chicken.id, testDb);
    expect(await getAllFoods(testDb)).toHaveLength(0);

    const refreshedToday = await resolveAndSyncTodayMealLog('2026-06-15', testDb);
    const refreshedLunch = refreshedToday.slots.find((s) => s.slotType === 'lunch')!;
    expect(refreshedLunch.items).toHaveLength(1);
    expect(refreshedLunch.items[0].foodName).toBe('Grilled Chicken');
  });

  it('auto-attaches scheduled split day meal plan, prevents duplicate daily logs, supports switching plan & extra meals, and persists across reload', async () => {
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
    await addFoodToMealPlanSlot(trainingPlan.id, 'breakfast', oats.id, 1, testDb);

    const restPlan = await createMealPlanRecord('Rest Day Meal', testDb);
    const secondSlotType = STANDARD_MEAL_SLOTS[STANDARD_MEAL_SLOTS.length - 1].slotType;
    const manualSlotType = STANDARD_MEAL_SLOTS[1].slotType;
    await addFoodToMealPlanSlot(restPlan.id, secondSlotType, whey.id, 1, testDb);

    // Attach Training Day Meal to Split Day 1
    const split = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
    await setCycleStartDate('2026-06-15', testDb);
    await setDayMealPlan(split.days[0].id, trainingPlan.id, testDb);

    // First load resolves Training Day Meal into Breakfast automatically
    const snap1 = await resolveAndSyncTodayMealLog('2026-06-15', testDb);
    expect(snap1.activeMealPlan?.name).toBe('Training Day Meal');
    expect(snap1.slots).toHaveLength(STANDARD_MEAL_SLOTS.length);
    expect(snap1.slots[0].items.map((i) => i.foodName)).toEqual(['Rolled Oats']);

    // Reloading does NOT create duplicate daily logs or duplicate slots
    const snap2 = await resolveAndSyncTodayMealLog('2026-06-15', testDb);
    expect(await testDb.dailyMealLogs.count()).toBe(1);
    expect(snap2.slots).toHaveLength(STANDARD_MEAL_SLOTS.length);

    // Manually add whey to second standard slot and add an Extra Meal
    const manualSlot = snap2.slots.find((s) => s.slotType === manualSlotType)!;
    const updatedManual = await addFoodToDailySlot(manualSlot.id, whey.id, 2, testDb);
    expect(updatedManual.items[0].calories).toBe(240);

    const scaledManual = await updateDailySlotFoodServings(
      manualSlot.id,
      updatedManual.items[0].id,
      1,
      testDb,
    );
    expect(scaledManual.items[0].calories).toBe(120);

    const extra = await addExtraMealSlot(snap2.log.id, 'Post-Workout Shake', testDb);
    await toggleDailySlotCompletion(extra.id, true, testDb);

    // Switch plan to Rest Day Meal -> replaces fromPlan items, preserves manual items & Extra Meal
    const switched = await selectMealPlanForToday('2026-06-15', restPlan.id, testDb);
    expect(switched.activeMealPlan?.name).toBe('Rest Day Meal');
    expect(switched.slots.find((s) => s.slotType === 'breakfast')!.items).toHaveLength(0);
    expect(switched.slots.find((s) => s.slotType === secondSlotType)!.items[0].foodName).toBe('Whey Isolate');
    expect(switched.slots.find((s) => s.slotType === manualSlotType)!.items[0].foodName).toBe('Whey Isolate');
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
    expect(reloaded.slots).toHaveLength(STANDARD_MEAL_SLOTS.length + 1);

    // Delete extra meal and remove manual item
    await deleteExtraMealSlot(extra.id, reopened);
    await removeFoodFromDailySlot(manualSlot.id, scaledManual.items[0].id, reopened);

    // Deleting meal plan unlinks both splitDays and dailyMealLogs safely
    await deleteMealPlanRecord(restPlan.id, reopened);
    const finalSnap = await resolveAndSyncTodayMealLog('2026-06-15', reopened);
    expect(finalSnap.activeMealPlan).toBeNull();
    expect(finalSnap.slots).toHaveLength(STANDARD_MEAL_SLOTS.length);
    expect((await getNutritionGoals(reopened)).proteinGrams).toBe(180);
  });
});
