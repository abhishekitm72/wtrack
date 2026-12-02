import {
  MAX_EXTRA_MEAL_TITLE_LENGTH,
  MAX_SERVINGS,
  MIN_SERVINGS,
} from '../../constants/nutrition.constants.ts';
import { ACTIVE_SPLIT_CONFIG_ID } from '../../constants/split.constants.ts';
import {
  scaleFoodMacros,
  scalePlanItemMacros,
} from '../../features/meals/services/nutrition.service.ts';
import { resolveScheduledSplitDay } from '../../features/today/services/splitCycle.service.ts';
import { toLocalDateKey } from '../../utils/date.ts';
import { generateId } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import type {
  DailyMealLog,
  DailyMealSlot,
  FoodItem,
  LoggedFoodItem,
  MealPlan,
  MealPlanSlot,
  NutritionGoals,
} from '../types.ts';
import { createDefaultNutritionGoals } from './nutritionGoals.repository.ts';

export interface TodayMealsSnapshot {
  date: string;
  log: DailyMealLog;
  slots: DailyMealSlot[];
  activeMealPlan: MealPlan | null;
  allMealPlans: MealPlan[];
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

function buildPlanLoggedItems(slot: MealPlanSlot): LoggedFoodItem[] {
  return slot.items
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((item) => {
      const scaled = scalePlanItemMacros(item);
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

function getSortedPlanSlots(plan: MealPlan | null): MealPlanSlot[] {
  if (!plan) return [];
  return (plan.slots ?? []).slice().sort((a, b) => a.order - b.order);
}

/**
 * Resolves today's daily meal log (auto-attaching today's scheduled split day's meal plan),
 * creating dynamic slots strictly from the attached plan's user-defined meals without duplicating logs/slots.
 */
export async function resolveAndSyncTodayMealLog(
  dateKey: string = toLocalDateKey(new Date()),
  database: WTrackDatabase = db,
): Promise<TodayMealsSnapshot> {
  return database.transaction(
    'rw',
    [
      database.splitConfig,
      database.splitDays,
      database.workoutSessions,
      database.mealPlans,
      database.foods,
      database.nutritionGoals,
      database.dailyMealLogs,
      database.dailyMealSlots,
    ],
    async () => {
      const [config, splitDays, workoutSessions, rawPlans, rawFoods, storedGoals] =
        await Promise.all([
          database.splitConfig.get(ACTIVE_SPLIT_CONFIG_ID),
          database.splitDays.orderBy('dayIndex').toArray(),
          database.workoutSessions.toArray(),
          database.mealPlans.toArray(),
          database.foods.toArray(),
          database.nutritionGoals.get('active'),
        ]);

      const allMealPlans = [...rawPlans].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      );
      const mealPlanMap = new Map(allMealPlans.map((p) => [p.id, p]));
      const allFoods = [...rawFoods].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      );
      const goals = storedGoals ?? createDefaultNutritionGoals();

      let scheduledMealPlanId: string | null = null;
      if (splitDays.length > 0) {
        const restOverrideDates = workoutSessions
          .filter((ws) => ws.isRestOverride)
          .map((ws) => ws.date);
        const resolved = resolveScheduledSplitDay({
          targetDate: dateKey,
          cycleStartDate: config?.cycleStartDate ?? dateKey,
          days: splitDays,
          restOverrideDates,
        });
        if (resolved?.splitDay.mealPlanId && mealPlanMap.has(resolved.splitDay.mealPlanId)) {
          scheduledMealPlanId = resolved.splitDay.mealPlanId;
        }
      }

      const now = new Date().toISOString();
      let log = await database.dailyMealLogs.where('date').equals(dateKey).first();

      if (!log) {
        log = {
          id: generateId(),
          date: dateKey,
          mealPlanId: scheduledMealPlanId,
          isManualPlanOverride: false,
          createdAt: now,
          updatedAt: now,
        };
        await database.dailyMealLogs.add(log);

        const activePlan = scheduledMealPlanId ? mealPlanMap.get(scheduledMealPlanId) ?? null : null;
        const planSlots = getSortedPlanSlots(activePlan);
        if (planSlots.length > 0) {
          const initialSlots: DailyMealSlot[] = planSlots.map((planSlot, index) => ({
            id: generateId(),
            dailyMealLogId: log!.id,
            planSlotId: planSlot.id,
            title: planSlot.title,
            time: planSlot.time ?? '',
            orderIndex: index,
            isExtra: false,
            isCompleted: false,
            items: buildPlanLoggedItems(planSlot),
            createdAt: now,
            updatedAt: now,
          }));
          await database.dailyMealSlots.bulkAdd(initialSlots);
        }
      } else if (!log.isManualPlanOverride) {
        const scheduledPlan = scheduledMealPlanId
          ? mealPlanMap.get(scheduledMealPlanId) ?? null
          : null;
        const planChanged = log.mealPlanId !== scheduledMealPlanId;
        const planUpdated = scheduledPlan !== null && scheduledPlan.updatedAt > log.updatedAt;

        if (planChanged || planUpdated) {
          const existingSlots = await database.dailyMealSlots
            .where('dailyMealLogId')
            .equals(log.id)
            .toArray();

          log = {
            ...log,
            mealPlanId: scheduledMealPlanId,
            updatedAt: now,
          };
          await database.dailyMealLogs.put(log);

          const targetPlanSlots = getSortedPlanSlots(scheduledPlan);
          const targetPlanSlotIds = new Set(targetPlanSlots.map((s) => s.id));
          const existingByPlanSlotId = new Map(
            existingSlots
              .filter((s) => !s.isExtra && s.planSlotId)
              .map((s) => [s.planSlotId!, s]),
          );

          const toPut: DailyMealSlot[] = [];
          const toDelete: string[] = [];

          // Remove stale plan slots that are no longer in the scheduled plan (unless completed or holding manual items)
          for (const existing of existingSlots) {
            if (existing.isExtra) continue;
            if (!existing.planSlotId || !targetPlanSlotIds.has(existing.planSlotId)) {
              const manualItems = existing.items.filter((item) => !item.fromPlan);
              if (existing.isCompleted || manualItems.length > 0) {
                toPut.push({
                  ...existing,
                  planSlotId: null,
                  items: existing.isCompleted ? existing.items : manualItems,
                  updatedAt: now,
                });
              } else {
                toDelete.push(existing.id);
              }
            }
          }

          // Upsert current scheduled plan slots in order
          targetPlanSlots.forEach((planSlot, index) => {
            const existing = existingByPlanSlotId.get(planSlot.id);
            if (!existing) {
              toPut.push({
                id: generateId(),
                dailyMealLogId: log!.id,
                planSlotId: planSlot.id,
                title: planSlot.title,
                time: planSlot.time ?? '',
                orderIndex: index,
                isExtra: false,
                isCompleted: false,
                items: buildPlanLoggedItems(planSlot),
                createdAt: now,
                updatedAt: now,
              });
            } else if (existing.isCompleted) {
              toPut.push({
                ...existing,
                orderIndex: index,
              });
            } else if (!planChanged && scheduledPlan && existing.updatedAt >= scheduledPlan.updatedAt) {
              toPut.push({
                ...existing,
                title: planSlot.title,
                time: planSlot.time ?? '',
                orderIndex: index,
              });
            } else {
              const manualItems = existing.items.filter((item) => !item.fromPlan);
              toPut.push({
                ...existing,
                title: planSlot.title,
                time: planSlot.time ?? '',
                orderIndex: index,
                items: [...buildPlanLoggedItems(planSlot), ...manualItems],
                updatedAt: now,
              });
            }
          });

          // Ensure extra slots remain ordered cleanly after planned slots
          const extraSlots = existingSlots
            .filter((s) => s.isExtra)
            .sort((a, b) => a.orderIndex - b.orderIndex);
          extraSlots.forEach((extra, idx) => {
            toPut.push({
              ...extra,
              orderIndex: targetPlanSlots.length + idx,
            });
          });

          if (toDelete.length > 0) {
            await database.dailyMealSlots.bulkDelete(toDelete);
          }
          if (toPut.length > 0) {
            await database.dailyMealSlots.bulkPut(toPut);
          }
        }
      }

      const slots = (
        await database.dailyMealSlots.where('dailyMealLogId').equals(log.id).toArray()
      ).sort((a, b) => a.orderIndex - b.orderIndex);

      const activeMealPlan = log.mealPlanId ? mealPlanMap.get(log.mealPlanId) ?? null : null;

      return {
        date: dateKey,
        log,
        slots,
        activeMealPlan,
        allMealPlans,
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
  await database.transaction('rw', database.dailyMealSlots, async () => {
    const slot = await database.dailyMealSlots.get(slotId);
    if (!slot) return;
    if (!slot.isExtra) {
      throw new Error('Planned meal slots cannot be deleted from Today.');
    }
    await database.dailyMealSlots.delete(slotId);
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
