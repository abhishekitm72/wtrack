import {
  MAX_EXTRA_MEAL_TITLE_LENGTH,
  MAX_SERVINGS,
  MIN_SERVINGS,
  RECENT_FOODS_DAYS,
} from '../../constants/nutrition.constants.ts';
import {
  scaleFoodMacros,
  scaleMealItemMacros,
} from '../../features/meals/services/nutrition.service.ts';
import {
  pickRecentFoods,
  type RecentFood,
} from '../../features/meals/services/recentFoods.service.ts';
import { addCalendarDays, toLocalDateKey } from '../../utils/date.ts';
import { dailyMealLogIdForDate, generateId, plannedMealSlotId } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import type {
  DailyMealLog,
  DailyMealSlot,
  FoodItem,
  LoggedFoodItem,
  MealTemplate,
  NutritionGoals,
} from '../types.ts';
import { createDefaultNutritionGoals } from './nutritionGoals.repository.ts';
import { recordSyncDeletion, recordSyncDeletions } from './syncDeletion.repository.ts';

export interface TodayMealsSnapshot {
  date: string;
  log: DailyMealLog;
  slots: DailyMealSlot[];
  allFoods: FoodItem[];
  goals: NutritionGoals;
}

function validateServings(servings: number): number {
  if (!Number.isFinite(servings) || servings < MIN_SERVINGS || servings > MAX_SERVINGS) {
    throw new Error(`Servings must be between ${MIN_SERVINGS} and ${MAX_SERVINGS}.`);
  }
  return Math.round(servings * 100) / 100;
}

function validateOptionalMealTime(time?: string): string {
  const trimmed = (time ?? '').trim();
  if (!trimmed) return '';
  if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(trimmed)) {
    throw new Error('Meal time must be in HH:mm format.');
  }
  return trimmed;
}

function buildLoggedItemsFromMeal(meal: MealTemplate): LoggedFoodItem[] {
  return (meal.items ?? [])
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((item) => {
      const scaled = scaleMealItemMacros(item);
      return {
        id: generateId(),
        foodId: item.foodId,
        foodName: item.foodName,
        servingSize: item.servingSize,
        servings: item.servings,
        calories: scaled.calories,
        proteinGrams: scaled.proteinGrams,
        carbsGrams: scaled.carbsGrams,
        fatGrams: scaled.fatGrams,
        fromPlan: true,
      };
    });
}

/**
 * Resolves today's daily meal log directly from the user's defined daily meals,
 * syncing additions, edits, reorders, and deletions cleanly without duplicating logs/slots
 * or overwriting completed meals / manual items.
 */
export async function resolveAndSyncTodayMealLog(
  dateKey: string = toLocalDateKey(new Date()),
  database: WTrackDatabase = db,
): Promise<TodayMealsSnapshot> {
  return database.transaction(
    'rw',
    [
      database.meals,
      database.foods,
      database.nutritionGoals,
      database.dailyMealLogs,
      database.dailyMealSlots,
      database.syncDeletions,
    ],
    async () => {
      const [rawMeals, rawFoods, storedGoals] = await Promise.all([
        database.meals.toArray(),
        database.foods.toArray(),
        database.nutritionGoals.get('active'),
      ]);

      const meals = [...rawMeals].sort((a, b) => a.order - b.order);
      const allFoods = [...rawFoods].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      );
      const goals = storedGoals ?? createDefaultNutritionGoals();

      const now = new Date().toISOString();
      let log = await database.dailyMealLogs.where('date').equals(dateKey).first();

      if (!log) {
        log = {
          id: dailyMealLogIdForDate(dateKey),
          date: dateKey,
          mealPlanId: null,
          isManualPlanOverride: false,
          createdAt: now,
          updatedAt: now,
        };
        await database.dailyMealLogs.add(log);

        if (meals.length > 0) {
          const initialSlots: DailyMealSlot[] = meals.map((meal, index) => ({
            id: plannedMealSlotId(dateKey, meal.id),
            dailyMealLogId: log!.id,
            planSlotId: meal.id,
            title: meal.title,
            time: meal.time ?? '',
            orderIndex: index,
            isExtra: false,
            isCompleted: false,
            items: buildLoggedItemsFromMeal(meal),
            createdAt: now,
            updatedAt: now,
          }));
          await database.dailyMealSlots.bulkAdd(initialSlots);
        }
      } else {
        const existingSlots = await database.dailyMealSlots
          .where('dailyMealLogId')
          .equals(log.id)
          .toArray();

        const targetMealIds = new Set(meals.map((meal) => meal.id));
        const existingByMealId = new Map(
          existingSlots
            .filter((slot) => !slot.isExtra && slot.planSlotId)
            .map((slot) => [slot.planSlotId!, slot]),
        );

        const toPut: DailyMealSlot[] = [];
        const toDelete: string[] = [];
        const takenSlotIds = new Set(existingSlots.map((slot) => slot.id));

        // Remove or detach slots whose meal template no longer exists
        for (const existing of existingSlots) {
          if (existing.isExtra) continue;
          if (!existing.planSlotId || !targetMealIds.has(existing.planSlotId)) {
            const manualItems = existing.items.filter((item) => !item.fromPlan);
            if (existing.isCompleted || manualItems.length > 0) {
              if (existing.planSlotId !== null || (!existing.isCompleted && existing.items.length !== manualItems.length)) {
                toPut.push({
                  ...existing,
                  planSlotId: null,
                  items: existing.isCompleted ? existing.items : manualItems,
                  updatedAt: now,
                });
              }
            } else {
              toDelete.push(existing.id);
            }
          }
        }

        // Sync current meals into today's slots
        meals.forEach((meal, index) => {
          const existing = existingByMealId.get(meal.id);
          if (!existing) {
            // Same id on every device for this day's planned meal (see utils/id.ts)
            const plannedId = plannedMealSlotId(dateKey, meal.id);
            const id = takenSlotIds.has(plannedId) ? generateId() : plannedId;
            takenSlotIds.add(id);
            toPut.push({
              id,
              dailyMealLogId: log!.id,
              planSlotId: meal.id,
              title: meal.title,
              time: meal.time ?? '',
              orderIndex: index,
              isExtra: false,
              isCompleted: false,
              items: buildLoggedItemsFromMeal(meal),
              createdAt: now,
              updatedAt: now,
            });
          } else if (existing.isCompleted) {
            if (existing.orderIndex !== index) {
              toPut.push({ ...existing, orderIndex: index });
            }
          } else if (meal.updatedAt > existing.updatedAt) {
            const manualItems = existing.items.filter((item) => !item.fromPlan);
            toPut.push({
              ...existing,
              title: meal.title,
              time: meal.time ?? '',
              orderIndex: index,
              items: [...buildLoggedItemsFromMeal(meal), ...manualItems],
              updatedAt: now,
            });
          } else if (
            existing.title !== meal.title ||
            (existing.time ?? '') !== (meal.time ?? '') ||
            existing.orderIndex !== index
          ) {
            toPut.push({
              ...existing,
              title: meal.title,
              time: meal.time ?? '',
              orderIndex: index,
            });
          }
        });

        // Keep extra meals ordered after template meals
        const extraSlots = existingSlots
          .filter((slot) => slot.isExtra)
          .sort((a, b) => a.orderIndex - b.orderIndex);
        extraSlots.forEach((extra, idx) => {
          const desiredOrder = meals.length + idx;
          if (extra.orderIndex !== desiredOrder) {
            toPut.push({ ...extra, orderIndex: desiredOrder });
          }
        });

        if (toDelete.length > 0) {
          await database.dailyMealSlots.bulkDelete(toDelete);
          await recordSyncDeletions('dailyMealSlots', toDelete, database);
        }
        if (toPut.length > 0) {
          await database.dailyMealSlots.bulkPut(toPut);
        }
        if (toDelete.length > 0 || toPut.length > 0) {
          log = { ...log, updatedAt: now };
          await database.dailyMealLogs.put(log);
        }
      }

      const slots = (
        await database.dailyMealSlots.where('dailyMealLogId').equals(log.id).toArray()
      ).sort((a, b) => a.orderIndex - b.orderIndex);

      return {
        date: dateKey,
        log,
        slots,
        allFoods,
        goals,
      };
    },
  );
}

export async function addFoodToDailySlot(
  slotId: string,
  foodId: string,
  servings: number = 1,
  database: WTrackDatabase = db,
): Promise<DailyMealSlot> {
  const validServings = validateServings(servings);

  return database.transaction('rw', database.dailyMealSlots, database.foods, async () => {
    const [slot, food] = await Promise.all([
      database.dailyMealSlots.get(slotId),
      database.foods.get(foodId),
    ]);
    if (!slot) throw new Error('Meal slot not found.');
    if (!food) throw new Error('Food item not found.');

    const scaled = scaleFoodMacros(food, validServings);
    const logged: LoggedFoodItem = {
      id: generateId(),
      foodId: food.id,
      foodName: food.name,
      servingSize: food.servingSize,
      servings: validServings,
      calories: scaled.calories,
      proteinGrams: scaled.proteinGrams,
      carbsGrams: scaled.carbsGrams,
      fatGrams: scaled.fatGrams,
      fromPlan: false,
    };

    const updated: DailyMealSlot = {
      ...slot,
      items: [...slot.items, logged],
      updatedAt: new Date().toISOString(),
    };
    await database.dailyMealSlots.put(updated);
    return updated;
  });
}

export async function removeFoodFromDailySlot(
  slotId: string,
  itemId: string,
  database: WTrackDatabase = db,
): Promise<DailyMealSlot> {
  return database.transaction('rw', database.dailyMealSlots, async () => {
    const slot = await database.dailyMealSlots.get(slotId);
    if (!slot) throw new Error('Meal slot not found.');

    const updated: DailyMealSlot = {
      ...slot,
      items: slot.items.filter((item) => item.id !== itemId),
      updatedAt: new Date().toISOString(),
    };
    await database.dailyMealSlots.put(updated);
    return updated;
  });
}

export async function toggleDailySlotCompletion(
  slotId: string,
  isCompleted: boolean,
  database: WTrackDatabase = db,
): Promise<DailyMealSlot> {
  return database.transaction('rw', database.dailyMealSlots, async () => {
    const slot = await database.dailyMealSlots.get(slotId);
    if (!slot) throw new Error('Meal slot not found.');

    const updated: DailyMealSlot = {
      ...slot,
      isCompleted,
      updatedAt: new Date().toISOString(),
    };
    await database.dailyMealSlots.put(updated);
    return updated;
  });
}

/**
 * "Ate as planned": ticks every planned meal of the day that has food and isn't ticked yet, in one
 * transaction. Extra meals and empty meals are left alone. Returns the meals it ticked.
 */
export async function completePlannedMealSlots(
  dailyMealLogId: string,
  database: WTrackDatabase = db,
): Promise<DailyMealSlot[]> {
  return database.transaction('rw', database.dailyMealSlots, async () => {
    const slots = await database.dailyMealSlots
      .where('dailyMealLogId')
      .equals(dailyMealLogId)
      .toArray();
    const now = new Date().toISOString();
    const ticked = slots
      .filter((slot) => !slot.isExtra && !slot.isCompleted && slot.items.length > 0)
      .map((slot) => ({ ...slot, isCompleted: true, updatedAt: now }));
    if (ticked.length > 0) {
      await database.dailyMealSlots.bulkPut(ticked);
    }
    return ticked;
  });
}

/** Foods added to meals by hand from `RECENT_FOODS_DAYS` days ago up to `todayKey`, newest first. */
export async function getRecentFoods(
  todayKey: string = toLocalDateKey(new Date()),
  database: WTrackDatabase = db,
): Promise<RecentFood[]> {
  const fromKey = addCalendarDays(todayKey, -RECENT_FOODS_DAYS);
  const logs = await database.dailyMealLogs.where('date').between(fromKey, todayKey, true, true).toArray();
  if (logs.length === 0) return [];

  const [slots, foods] = await Promise.all([
    database.dailyMealSlots.where('dailyMealLogId').anyOf(logs.map((log) => log.id)).toArray(),
    database.foods.toArray(),
  ]);
  const days = logs.map((log) => ({
    date: log.date,
    slots: slots.filter((slot) => slot.dailyMealLogId === log.id),
  }));
  return pickRecentFoods(days, new Map(foods.map((food) => [food.id, food])));
}

export async function addExtraMealSlot(
  dailyMealLogId: string,
  title: string,
  time: string = '',
  database: WTrackDatabase = db,
): Promise<DailyMealSlot> {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error('Meal title is required.');
  }
  if (trimmed.length > MAX_EXTRA_MEAL_TITLE_LENGTH) {
    throw new Error(`Meal title must be at most ${MAX_EXTRA_MEAL_TITLE_LENGTH} characters.`);
  }
  const validTime = validateOptionalMealTime(time);

  return database.transaction('rw', database.dailyMealLogs, database.dailyMealSlots, async () => {
    const log = await database.dailyMealLogs.get(dailyMealLogId);
    if (!log) throw new Error('Daily meal log not found.');

    const existing = await database.dailyMealSlots
      .where('dailyMealLogId')
      .equals(dailyMealLogId)
      .toArray();
    const maxOrder = existing.reduce((max, s) => Math.max(max, s.orderIndex), -1);
    const now = new Date().toISOString();

    const extraSlot: DailyMealSlot = {
      id: generateId(),
      dailyMealLogId,
      planSlotId: null,
      title: trimmed,
      time: validTime,
      orderIndex: maxOrder + 1,
      isExtra: true,
      isCompleted: false,
      items: [],
      createdAt: now,
      updatedAt: now,
    };
    await database.dailyMealSlots.add(extraSlot);
    return extraSlot;
  });
}

export async function deleteExtraMealSlot(
  slotId: string,
  database: WTrackDatabase = db,
): Promise<void> {
  await database.transaction('rw', database.dailyMealSlots, database.syncDeletions, async () => {
    const slot = await database.dailyMealSlots.get(slotId);
    if (!slot) return;
    if (!slot.isExtra) {
      throw new Error('Planned meal slots cannot be deleted from Today.');
    }
    await database.dailyMealSlots.delete(slotId);
    await recordSyncDeletion('dailyMealSlots', slotId, database);
  });
}

export interface DailyMealLogWithSlots {
  log: DailyMealLog;
  slots: DailyMealSlot[];
}

/**
 * Loads all DailyMealLogs and their slots for a local date range `[startDate, endDate]` inclusive.
 */
export async function getNutritionRangeLogs(
  startDate: string,
  endDate: string,
  database: WTrackDatabase = db,
): Promise<DailyMealLogWithSlots[]> {
  const logs = await database.dailyMealLogs
    .where('date')
    .between(startDate, endDate, true, true)
    .toArray();

  if (logs.length === 0) {
    return [];
  }

  const logIds = logs.map((l) => l.id);
  const allSlots = await database.dailyMealSlots
    .where('dailyMealLogId')
    .anyOf(logIds)
    .toArray();

  const slotsByLogId = new Map<string, DailyMealSlot[]>();
  for (const slot of allSlots) {
    const list = slotsByLogId.get(slot.dailyMealLogId) ?? [];
    list.push(slot);
    slotsByLogId.set(slot.dailyMealLogId, list);
  }

  return logs
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((log) => ({
      log,
      slots: (slotsByLogId.get(log.id) ?? []).sort((a, b) => a.orderIndex - b.orderIndex),
    }));
}
