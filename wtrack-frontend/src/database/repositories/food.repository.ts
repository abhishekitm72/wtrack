import {
  MAX_FOOD_CALORIES,
  MAX_FOOD_MACRO_G,
  MAX_FOOD_NAME_LENGTH,
  MAX_SERVING_SIZE_LENGTH,
  MIN_FOOD_MACRO,
} from '../../constants/nutrition.constants.ts';
import { generateId } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import type { CreateFoodInput, FoodItem, UpdateFoodInput } from '../types.ts';

function validateName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Food name is required.');
  }
  if (trimmed.length > MAX_FOOD_NAME_LENGTH) {
    throw new Error(`Food name must be at most ${MAX_FOOD_NAME_LENGTH} characters.`);
  }
  return trimmed;
}

function validateServingSize(servingSize: string): string {
  const trimmed = servingSize.trim();
  if (!trimmed) {
    throw new Error('Serving size is required.');
  }
  if (trimmed.length > MAX_SERVING_SIZE_LENGTH) {
    throw new Error(`Serving size must be at most ${MAX_SERVING_SIZE_LENGTH} characters.`);
  }
  return trimmed;
}

function validateMacro(value: number, max: number, label: string): number {
  if (!Number.isFinite(value) || value < MIN_FOOD_MACRO || value > max) {
    throw new Error(`${label} must be between ${MIN_FOOD_MACRO} and ${max}.`);
  }
  return Math.round(value * 10) / 10;
}

export async function getAllFoods(database: WTrackDatabase = db): Promise<FoodItem[]> {
  const rows = await database.foods.toArray();
  return rows.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

export async function getFoodById(
  id: string,
  database: WTrackDatabase = db,
): Promise<FoodItem | undefined> {
  return database.foods.get(id);
}

export async function createFood(
  input: CreateFoodInput,
  database: WTrackDatabase = db,
): Promise<FoodItem> {
  const now = new Date().toISOString();
  const food: FoodItem = {
    id: generateId(),
    name: validateName(input.name),
    servingSize: validateServingSize(input.servingSize),
    calories: Math.round(validateMacro(input.calories, MAX_FOOD_CALORIES, 'Calories')),
    proteinGrams: validateMacro(input.proteinGrams, MAX_FOOD_MACRO_G, 'Protein'),
    carbsGrams: validateMacro(input.carbsGrams, MAX_FOOD_MACRO_G, 'Carbs'),
    fatGrams: validateMacro(input.fatGrams, MAX_FOOD_MACRO_G, 'Fat'),
    createdAt: now,
    updatedAt: now,
  };
  await database.foods.add(food);
  return food;
}

export async function updateFood(
  id: string,
  patch: UpdateFoodInput,
  database: WTrackDatabase = db,
): Promise<FoodItem> {
  return database.transaction('rw', database.foods, async () => {
    const existing = await database.foods.get(id);
    if (!existing) {
      throw new Error('Food item not found.');
    }

    const updated: FoodItem = {
      ...existing,
      name: patch.name !== undefined ? validateName(patch.name) : existing.name,
      servingSize:
        patch.servingSize !== undefined
          ? validateServingSize(patch.servingSize)
          : existing.servingSize,
      calories:
        patch.calories !== undefined
          ? Math.round(validateMacro(patch.calories, MAX_FOOD_CALORIES, 'Calories'))
          : existing.calories,
      proteinGrams:
        patch.proteinGrams !== undefined
          ? validateMacro(patch.proteinGrams, MAX_FOOD_MACRO_G, 'Protein')
          : existing.proteinGrams,
      carbsGrams:
        patch.carbsGrams !== undefined
          ? validateMacro(patch.carbsGrams, MAX_FOOD_MACRO_G, 'Carbs')
          : existing.carbsGrams,
      fatGrams:
        patch.fatGrams !== undefined
          ? validateMacro(patch.fatGrams, MAX_FOOD_MACRO_G, 'Fat')
          : existing.fatGrams,
      updatedAt: new Date().toISOString(),
    };

    await database.foods.put(updated);
    return updated;
  });
}

export async function getFoodUsageCount(
  foodId: string,
  database: WTrackDatabase = db,
): Promise<number> {
  const plans = await database.mealPlans.toArray();
  return plans.filter((plan) =>
    (plan.slots ?? []).some((slot) => slot.items.some((item) => item.foodId === foodId)),
  ).length;
}

/**
 * Deletes a food from the library while preserving historical logged meal snapshots
 * and removing references from meal plan templates transactionally.
 */
export async function deleteFood(
  id: string,
  database: WTrackDatabase = db,
): Promise<void> {
  await database.transaction('rw', database.foods, database.mealPlans, async () => {
    const existing = await database.foods.get(id);
    if (!existing) {
      return;
    }

    await database.foods.delete(id);

    const plans = await database.mealPlans.toArray();
    const now = new Date().toISOString();

    for (const plan of plans) {
      let modified = false;
      const nextSlots = (plan.slots ?? []).map((slot) => {
        const remaining = slot.items.filter((item) => item.foodId !== id);
        if (remaining.length !== slot.items.length) {
          modified = true;
          return {
            ...slot,
            items: remaining.map((item, idx) => ({ ...item, order: idx })),
          };
        }
        return slot;
      });

      if (modified) {
        await database.mealPlans.put({
          ...plan,
          slots: nextSlots,
          updatedAt: now,
        });
      }
    }
  });
}
