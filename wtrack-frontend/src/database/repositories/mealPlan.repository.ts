import {
  MAX_MEAL_PLAN_NAME_LENGTH,
  MAX_MEAL_SLOT_TITLE_LENGTH,
  MAX_SERVINGS,
  MIN_SERVINGS,
} from '../../constants/nutrition.constants.ts';
import { generateId } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import type {
  AddMealPlanSlotInput,
  MealPlan,
  MealPlanFoodItem,
  MealPlanSlot,
  UpdateMealPlanSlotInput,
} from '../types.ts';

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

function validateMealSlotTitle(title: string): string {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error('Meal name is required.');
  }
  if (trimmed.length > MAX_MEAL_SLOT_TITLE_LENGTH) {
    throw new Error(`Meal name must be at most ${MAX_MEAL_SLOT_TITLE_LENGTH} characters.`);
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

function normalizeSlots(slots?: MealPlanSlot[]): MealPlanSlot[] {
  return (slots ?? [])
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((slot, idx) => ({
      id: slot.id,
      title: slot.title,
      time: slot.time ?? '',
      order: idx,
      items: (slot.items ?? [])
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((item, itemIdx) => ({ ...item, order: itemIdx })),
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
    slots: [],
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

export async function addMealSlotToPlan(
  planId: string,
  input: AddMealPlanSlotInput,
  database: WTrackDatabase = db,
): Promise<{ plan: MealPlan; slot: MealPlanSlot }> {
  const validTitle = validateMealSlotTitle(input.title);
  const validTime = validateMealTime(input.time);

  return database.transaction('rw', database.mealPlans, async () => {
    const plan = await database.mealPlans.get(planId);
    if (!plan) throw new Error('Meal plan not found.');

    const normalized = normalizeSlots(plan.slots);
    const newSlot: MealPlanSlot = {
      id: generateId(),
      title: validTitle,
      time: validTime,
      order: normalized.length,
      items: [],
    };
    const updated: MealPlan = {
      ...plan,
      slots: [...normalized, newSlot],
      updatedAt: new Date().toISOString(),
    };
    await database.mealPlans.put(updated);
    return { plan: updated, slot: newSlot };
  });
}

export async function updateMealSlotInPlan(
  planId: string,
  slotId: string,
  patch: UpdateMealPlanSlotInput,
  database: WTrackDatabase = db,
): Promise<MealPlan> {
  return database.transaction('rw', database.mealPlans, async () => {
    const plan = await database.mealPlans.get(planId);
    if (!plan) throw new Error('Meal plan not found.');

    const normalized = normalizeSlots(plan.slots);
    const exists = normalized.some((s) => s.id === slotId);
    if (!exists) throw new Error('Meal not found in plan.');

    const nextSlots = normalized.map((slot) => {
      if (slot.id !== slotId) return slot;
      return {
        ...slot,
        title: patch.title !== undefined ? validateMealSlotTitle(patch.title) : slot.title,
        time: patch.time !== undefined ? validateMealTime(patch.time) : slot.time,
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

export async function reorderMealSlotsInPlan(
  planId: string,
  orderedSlotIds: string[],
  database: WTrackDatabase = db,
): Promise<MealPlan> {
  return database.transaction('rw', database.mealPlans, async () => {
    const plan = await database.mealPlans.get(planId);
    if (!plan) throw new Error('Meal plan not found.');

    const normalized = normalizeSlots(plan.slots);
    const byId = new Map(normalized.map((s) => [s.id, s]));
    const reordered: MealPlanSlot[] = [];

    for (const id of orderedSlotIds) {
      const slot = byId.get(id);
      if (slot) {
        reordered.push({ ...slot, order: reordered.length });
        byId.delete(id);
      }
    }
    for (const remaining of byId.values()) {
      reordered.push({ ...remaining, order: reordered.length });
    }

    const updated: MealPlan = {
      ...plan,
      slots: reordered,
      updatedAt: new Date().toISOString(),
    };
    await database.mealPlans.put(updated);
    return updated;
  });
}

export async function deleteMealSlotFromPlan(
  planId: string,
  slotId: string,
  database: WTrackDatabase = db,
): Promise<MealPlan> {
  return database.transaction('rw', database.mealPlans, async () => {
    const plan = await database.mealPlans.get(planId);
    if (!plan) throw new Error('Meal plan not found.');

    const remaining = normalizeSlots(plan.slots)
      .filter((slot) => slot.id !== slotId)
      .map((slot, idx) => ({ ...slot, order: idx }));

    const updated: MealPlan = {
      ...plan,
      slots: remaining,
      updatedAt: new Date().toISOString(),
    };
    await database.mealPlans.put(updated);
    return updated;
  });
}

export async function addFoodToMealPlanSlot(
  planId: string,
  slotId: string,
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
    if (!normalizedSlots.some((slot) => slot.id === slotId)) {
      throw new Error('Meal not found in plan.');
    }

    const nextSlots = normalizedSlots.map((slot) => {
      if (slot.id !== slotId) return slot;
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

export async function removeFoodFromMealPlanSlot(
  planId: string,
  slotId: string,
  itemId: string,
  database: WTrackDatabase = db,
): Promise<MealPlan> {
  return database.transaction('rw', database.mealPlans, async () => {
    const plan = await database.mealPlans.get(planId);
    if (!plan) throw new Error('Meal plan not found.');

    const normalizedSlots = normalizeSlots(plan.slots);
    const nextSlots = normalizedSlots.map((slot) => {
      if (slot.id !== slotId) return slot;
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
    database.dailyMealSlots,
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

        const logIds = affectedLogs.map((log) => log.id);
        const affectedSlots = await database.dailyMealSlots
          .where('dailyMealLogId')
          .anyOf(logIds)
          .toArray();
        const slotsToDelete: string[] = [];
        const slotsToUpdate = [];

        for (const slot of affectedSlots) {
          if (slot.isExtra) continue;
          const manualItems = slot.items.filter((item) => !item.fromPlan);
          if (slot.isCompleted || manualItems.length > 0) {
            slotsToUpdate.push({
              ...slot,
              planSlotId: null,
              items: slot.isCompleted ? slot.items : manualItems,
              updatedAt: now,
            });
          } else {
            slotsToDelete.push(slot.id);
          }
        }

        if (slotsToDelete.length > 0) {
          await database.dailyMealSlots.bulkDelete(slotsToDelete);
        }
        if (slotsToUpdate.length > 0) {
          await database.dailyMealSlots.bulkPut(slotsToUpdate);
        }
      }
    },
  );
}
