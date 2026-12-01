import { generateId } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import type { MealPlan } from '../types.ts';

export async function getAllMealPlans(database: WTrackDatabase = db): Promise<MealPlan[]> {
  const plans = await database.mealPlans.toArray();
  return plans.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

export async function createMealPlanRecord(
  name: string,
  database: WTrackDatabase = db,
): Promise<MealPlan> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Meal plan name is required.');
  }
  const now = new Date().toISOString();
  const plan: MealPlan = {
    id: generateId(),
    name: trimmed,
    createdAt: now,
    updatedAt: now,
  };
  await database.mealPlans.add(plan);
  return plan;
}

export async function deleteMealPlanRecord(
  id: string,
  database: WTrackDatabase = db,
): Promise<void> {
  await database.transaction('rw', database.mealPlans, database.splitDays, async () => {
    await database.mealPlans.delete(id);
    const affectedDays = await database.splitDays.where('mealPlanId').equals(id).toArray();
    if (affectedDays.length > 0) {
      const now = new Date().toISOString();
      await database.splitDays.bulkPut(
        affectedDays.map((day) => ({
          ...day,
          mealPlanId: null,
          updatedAt: now,
        })),
      );
    }
  });
}
