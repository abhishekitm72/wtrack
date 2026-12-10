import {
  MAX_MEAL_TITLE_LENGTH,
  MAX_SERVINGS,
  MIN_SERVINGS,
} from '../../constants/nutrition.constants.ts';
import { generateId } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import { recordSyncDeletion, recordSyncDeletions } from './syncDeletion.repository.ts';
import type {
  CreateMealInput,
  MealFoodItem,
  MealTemplate,
  UpdateMealInput,
} from '../types.ts';

function validateMealTitle(title: string): string {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error('Meal name is required.');
  }
  if (trimmed.length > MAX_MEAL_TITLE_LENGTH) {
    throw new Error(`Meal name must be at most ${MAX_MEAL_TITLE_LENGTH} characters.`);
  }
  return trimmed;
}

function validateMealTime(time?: string): string {
  const trimmed = (time ?? '').trim();
  if (!trimmed) return '';
  if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(trimmed)) {
    throw new Error('Meal time must be in HH:mm format.');
  }
  return trimmed;
}

function validateServings(servings: number): number {
  if (!Number.isFinite(servings) || servings < MIN_SERVINGS || servings > MAX_SERVINGS) {
    throw new Error(`Servings must be between ${MIN_SERVINGS} and ${MAX_SERVINGS}.`);
  }
  return Math.round(servings * 100) / 100;
}

function normalizeItems(items?: MealFoodItem[]): MealFoodItem[] {
  return (items ?? [])
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((item, idx) => ({ ...item, order: idx }));
}

export async function getAllMeals(database: WTrackDatabase = db): Promise<MealTemplate[]> {
  const rows = await database.meals.toArray();
  return rows
    .sort((a, b) => a.order - b.order)
    .map((meal, idx) => ({
      ...meal,
      time: meal.time ?? '',
      order: idx,
      items: normalizeItems(meal.items),
    }));
}

export async function createMeal(
  input: CreateMealInput,
  database: WTrackDatabase = db,
): Promise<MealTemplate> {
  const validTitle = validateMealTitle(input.title);
  const validTime = validateMealTime(input.time);

  return database.transaction('rw', database.meals, async () => {
    const existing = await database.meals.toArray();
    const maxOrder = existing.reduce((max, item) => Math.max(max, item.order), -1);
    const now = new Date().toISOString();

    const meal: MealTemplate = {
      id: generateId(),
      title: validTitle,
      time: validTime,
      order: maxOrder + 1,
      items: [],
      createdAt: now,
      updatedAt: now,
    };
    await database.meals.add(meal);
    return meal;
  });
}

export async function updateMeal(
  id: string,
  patch: UpdateMealInput,
  database: WTrackDatabase = db,
): Promise<MealTemplate> {
  return database.transaction('rw', database.meals, async () => {
    const existing = await database.meals.get(id);
    if (!existing) {
      throw new Error('Meal not found.');
    }

    const updated: MealTemplate = {
      ...existing,
      title: patch.title !== undefined ? validateMealTitle(patch.title) : existing.title,
      time: patch.time !== undefined ? validateMealTime(patch.time) : existing.time ?? '',
      items: normalizeItems(existing.items),
      updatedAt: new Date().toISOString(),
    };
    await database.meals.put(updated);
    return updated;
  });
}

export async function reorderMeals(
  orderedIds: string[],
  database: WTrackDatabase = db,
): Promise<MealTemplate[]> {
  return database.transaction('rw', database.meals, async () => {
    const existing = await database.meals.toArray();
    const byId = new Map(existing.map((meal) => [meal.id, meal]));
    const now = new Date().toISOString();
    const reordered: MealTemplate[] = [];

    for (const id of orderedIds) {
      const meal = byId.get(id);
      if (meal) {
        reordered.push({ ...meal, order: reordered.length, updatedAt: now });
        byId.delete(id);
      }
    }
    for (const remaining of byId.values()) {
      reordered.push({ ...remaining, order: reordered.length, updatedAt: now });
    }

    await database.meals.bulkPut(reordered);
    return reordered;
  });
}

export async function deleteMeal(
  id: string,
  database: WTrackDatabase = db,
): Promise<void> {
  await database.transaction(
    'rw',
    [database.meals, database.dailyMealSlots, database.syncDeletions],
    async () => {
      await database.meals.delete(id);
      await recordSyncDeletion('meals', id, database);
      const now = new Date().toISOString();

      const remaining = (await database.meals.toArray())
        .sort((a, b) => a.order - b.order)
        .map((meal, idx) => (meal.order === idx ? meal : { ...meal, order: idx, updatedAt: now }));
      if (remaining.length > 0) {
        await database.meals.bulkPut(remaining);
      }

      const linkedSlots = await database.dailyMealSlots.where('planSlotId').equals(id).toArray();
      const toDelete: string[] = [];
      const toUpdate = [];

      for (const slot of linkedSlots) {
        if (slot.isExtra) continue;
        const manualItems = slot.items.filter((item) => !item.fromPlan);
        if (slot.isCompleted || manualItems.length > 0) {
          toUpdate.push({
            ...slot,
            planSlotId: null,
            items: slot.isCompleted ? slot.items : manualItems,
            updatedAt: now,
          });
        } else {
          toDelete.push(slot.id);
        }
      }

      if (toDelete.length > 0) {
        await database.dailyMealSlots.bulkDelete(toDelete);
        await recordSyncDeletions('dailyMealSlots', toDelete, database);
      }
      if (toUpdate.length > 0) {
        await database.dailyMealSlots.bulkPut(toUpdate);
      }
    },
  );
}

export async function addFoodToMeal(
  mealId: string,
  foodId: string,
  servings: number = 1,
  database: WTrackDatabase = db,
): Promise<MealTemplate> {
  const validServings = validateServings(servings);

  return database.transaction('rw', database.meals, database.foods, async () => {
    const [meal, food] = await Promise.all([
      database.meals.get(mealId),
      database.foods.get(foodId),
    ]);
    if (!meal) throw new Error('Meal not found.');
    if (!food) throw new Error('Food item not found.');

    const normalizedItems = normalizeItems(meal.items);
    const newItem: MealFoodItem = {
      id: generateId(),
      foodId: food.id,
      foodName: food.name,
      servingSize: food.servingSize,
      servings: validServings,
      caloriesPerServing: food.calories,
      proteinPerServing: food.proteinGrams,
      carbsPerServing: food.carbsGrams,
      fatPerServing: food.fatGrams,
      order: normalizedItems.length,
    };

    const updated: MealTemplate = {
      ...meal,
      items: [...normalizedItems, newItem],
      updatedAt: new Date().toISOString(),
    };
    await database.meals.put(updated);
    return updated;
  });
}

export async function updateMealFoodServings(
  mealId: string,
  itemId: string,
  servings: number,
  database: WTrackDatabase = db,
): Promise<MealTemplate> {
  const validServings = validateServings(servings);

  return database.transaction('rw', database.meals, async () => {
    const meal = await database.meals.get(mealId);
    if (!meal) throw new Error('Meal not found.');

    const normalizedItems = normalizeItems(meal.items);
    const exists = normalizedItems.some((item) => item.id === itemId);
    if (!exists) throw new Error('Food item not found in meal.');

    const updated: MealTemplate = {
      ...meal,
      items: normalizedItems.map((item) =>
        item.id === itemId ? { ...item, servings: validServings } : item,
      ),
      updatedAt: new Date().toISOString(),
    };
    await database.meals.put(updated);
    return updated;
  });
}

export async function removeFoodFromMeal(
  mealId: string,
  itemId: string,
  database: WTrackDatabase = db,
): Promise<MealTemplate> {
  return database.transaction('rw', database.meals, async () => {
    const meal = await database.meals.get(mealId);
    if (!meal) throw new Error('Meal not found.');

    const remaining = normalizeItems(meal.items)
      .filter((item) => item.id !== itemId)
      .map((item, idx) => ({ ...item, order: idx }));

    const updated: MealTemplate = {
      ...meal,
      items: remaining,
      updatedAt: new Date().toISOString(),
    };
    await database.meals.put(updated);
    return updated;
  });
}
