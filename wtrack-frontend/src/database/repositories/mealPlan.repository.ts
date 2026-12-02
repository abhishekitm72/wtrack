import {
  MAX_MEAL_PLAN_NAME_LENGTH,
  MAX_SERVINGS,
  MIN_SERVINGS,
  STANDARD_MEAL_SLOTS,
} from '../../constants/nutrition.constants.ts';
import { createEmptyMealPlanSlots } from '../../features/meals/services/nutrition.service.ts';
import { generateId } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import type { MealPlan, MealPlanFoodItem, MealPlanSlot, StandardMealSlotType } from '../types.ts';

function validatePlanName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Meal plan name is required.');
  }
  if (trimmed.length > MAX_MEAL_PLAN_NAME_LENGTH) {
    throw new Error(`Meal plan name must be at most ${MAX_MEAL_PLAN_NAME_LENGTH} characters.`);
  }
  return trimmed;
}

function validateServings(servings: number): number {
  if (!Number.isFinite(servings) || servings < MIN_SERVINGS || servings > MAX_SERVINGS) {
    throw new Error(`Servings must be between ${MIN_SERVINGS} and ${MAX_SERVINGS}.`);
  }
  return Math.round(servings * 100) / 100;
}

function normalizeSlots(slots?: MealPlanSlot[]): MealPlanSlot[] {
  const existingMap = new Map((slots ?? []).map((s) => [s.slotType, s.items]));
  return STANDARD_MEAL_SLOTS.map(({ slotType }) => ({
    slotType,
    items: (existingMap.get(slotType) ?? [])
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((item, idx) => ({ ...item, order: idx })),
  }));
}

export async function getAllMealPlans(database: WTrackDatabase = db): Promise<MealPlan[]> {
  const plans = await database.mealPlans.toArray();
  return plans
    .map((plan) => ({ ...plan, slots: normalizeSlots(plan.slots) }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

export async function getMealPlanById(
  id: string,
  database: WTrackDatabase = db,
): Promise<MealPlan | undefined> {
  const plan = await database.mealPlans.get(id);
  if (!plan) return undefined;
  return { ...plan, slots: normalizeSlots(plan.slots) };
}

export async function createMealPlanRecord(
  name: string,
  database: WTrackDatabase = db,
): Promise<MealPlan> {
  const validName = validatePlanName(name);
  const now = new Date().toISOString();
  const plan: MealPlan = {
    id: generateId(),
    name: validName,
    slots: createEmptyMealPlanSlots(),
    createdAt: now,
    updatedAt: now,
  };
  await database.mealPlans.add(plan);
  return plan;
}

export async function updateMealPlanName(
  id: string,
  name: string,
  database: WTrackDatabase = db,
): Promise<MealPlan> {
  const validName = validatePlanName(name);
  return database.transaction('rw', database.mealPlans, async () => {
    const existing = await database.mealPlans.get(id);
    if (!existing) {
      throw new Error('Meal plan not found.');
    }
    const updated: MealPlan = {
      ...existing,
      name: validName,
      slots: normalizeSlots(existing.slots),
      updatedAt: new Date().toISOString(),
    };
    await database.mealPlans.put(updated);
    return updated;
  });
}

export async function addFoodToMealPlanSlot(
  planId: string,
  slotType: StandardMealSlotType,
  foodId: string,
  servings: number = 1,
  database: WTrackDatabase = db,
): Promise<MealPlan> {
  const validServings = validateServings(servings);

  return database.transaction('rw', database.mealPlans, database.foods, async () => {
    const [plan, food] = await Promise.all([
      database.mealPlans.get(planId),
      database.foods.get(foodId),
    ]);
    if (!plan) throw new Error('Meal plan not found.');
    if (!food) throw new Error('Food item not found.');

    const normalizedSlots = normalizeSlots(plan.slots);
    const nextSlots = normalizedSlots.map((slot) => {
      if (slot.slotType !== slotType) return slot;
      const newItem: MealPlanFoodItem = {
        id: generateId(),
        foodId: food.id,
        foodName: food.name,
        servingSize: food.servingSize,
        servings: validServings,
        caloriesPerServing: food.calories,
        proteinPerServing: food.proteinGrams,
        carbsPerServing: food.carbsGrams,
        fatPerServing: food.fatGrams,
        order: slot.items.length,
      };
      return { ...slot, items: [...slot.items, newItem] };
    });

    const updated: MealPlan = {
      ...plan,
      slots: nextSlots,
      updatedAt: new Date().toISOString(),
    };
    await database.mealPlans.put(updated);
    return updated;
  });
}

export async function updateMealPlanItemServings(
  planId: string,
  slotType: StandardMealSlotType,
  itemId: string,
  servings: number,
  database: WTrackDatabase = db,
): Promise<MealPlan> {
  const validServings = validateServings(servings);

  return database.transaction('rw', database.mealPlans, async () => {
    const plan = await database.mealPlans.get(planId);
    if (!plan) throw new Error('Meal plan not found.');

    const normalizedSlots = normalizeSlots(plan.slots);
    const nextSlots = normalizedSlots.map((slot) => {
      if (slot.slotType !== slotType) return slot;
      return {
        ...slot,
        items: slot.items.map((item) =>
          item.id === itemId ? { ...item, servings: validServings } : item,
        ),
      };
    });

    const updated: MealPlan = {
      ...plan,
      slots: nextSlots,
      updatedAt: new Date().toISOString(),
    };
    await database.mealPlans.put(updated);
    return updated;
  });
}

export async function removeFoodFromMealPlanSlot(
  planId: string,
  slotType: StandardMealSlotType,
  itemId: string,
  database: WTrackDatabase = db,
): Promise<MealPlan> {
  return database.transaction('rw', database.mealPlans, async () => {
    const plan = await database.mealPlans.get(planId);
    if (!plan) throw new Error('Meal plan not found.');

    const normalizedSlots = normalizeSlots(plan.slots);
    const nextSlots = normalizedSlots.map((slot) => {
      if (slot.slotType !== slotType) return slot;
      const remaining = slot.items
        .filter((item) => item.id !== itemId)
        .map((item, idx) => ({ ...item, order: idx }));
      return { ...slot, items: remaining };
    });

    const updated: MealPlan = {
      ...plan,
      slots: nextSlots,
      updatedAt: new Date().toISOString(),
    };
    await database.mealPlans.put(updated);
    return updated;
  });
}

export async function deleteMealPlanRecord(
  id: string,
  database: WTrackDatabase = db,
): Promise<void> {
  await database.transaction(
    'rw',
    database.mealPlans,
    database.splitDays,
    database.dailyMealLogs,
    async () => {
      await database.mealPlans.delete(id);
      const now = new Date().toISOString();

      const affectedDays = await database.splitDays.where('mealPlanId').equals(id).toArray();
      if (affectedDays.length > 0) {
        await database.splitDays.bulkPut(
          affectedDays.map((day) => ({
            ...day,
            mealPlanId: null,
            updatedAt: now,
          })),
        );
      }

      const affectedLogs = await database.dailyMealLogs.where('mealPlanId').equals(id).toArray();
      if (affectedLogs.length > 0) {
        await database.dailyMealLogs.bulkPut(
          affectedLogs.map((log) => ({
            ...log,
            mealPlanId: null,
            updatedAt: now,
          })),
        );
      }
    },
  );
}
