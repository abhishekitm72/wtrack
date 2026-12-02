import {
  MAX_EXTRA_MEAL_TITLE_LENGTH,
  MAX_SERVINGS,
  MIN_SERVINGS,
  STANDARD_MEAL_SLOTS,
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

function buildPlanLoggedItems(plan: MealPlan, slotType: string): LoggedFoodItem[] {
  const slot = (plan.slots ?? []).find((s) => s.slotType === slotType);
  if (!slot) return [];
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

/**
 * Resolves today's daily meal log (auto-attaching today's scheduled split day's meal plan
 * when no manual override is set), creates the 4 standard slots (`Breakfast`, `Lunch`,
 * `Dinner`, `Snacks`) on first open without ever duplicating logs/slots, and returns the full snapshot.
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

      // Resolve today's scheduled split day to see if a meal plan is attached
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
        const initialSlots: DailyMealSlot[] = STANDARD_MEAL_SLOTS.map((slotDef, index) => ({
          id: generateId(),
          dailyMealLogId: log!.id,
          slotType: slotDef.slotType,
          title: slotDef.title,
          orderIndex: index,
          isExtra: false,
          isCompleted: false,
          items: activePlan ? buildPlanLoggedItems(activePlan, slotDef.slotType) : [],
          createdAt: now,
          updatedAt: now,
        }));
        await database.dailyMealSlots.bulkAdd(initialSlots);
      } else if (!log.isManualPlanOverride) {
        const scheduledPlan = scheduledMealPlanId
          ? mealPlanMap.get(scheduledMealPlanId) ?? null
          : null;
        const planChanged = log.mealPlanId !== scheduledMealPlanId;
        const planUpdated =
          scheduledPlan !== null && scheduledPlan.updatedAt > log.updatedAt;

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

          const updatedSlots = existingSlots.map((slot) => {
            if (slot.isExtra || slot.isCompleted) {
              return slot;
            }
            if (!planChanged && scheduledPlan && slot.updatedAt >= scheduledPlan.updatedAt) {
              return slot;
            }
            const manualItems = slot.items.filter((item) => !item.fromPlan);
            const planItems = scheduledPlan
              ? buildPlanLoggedItems(scheduledPlan, slot.slotType)
              : [];
            return {
              ...slot,
              items: [...planItems, ...manualItems],
              updatedAt: now,
            };
          });
          await database.dailyMealSlots.bulkPut(updatedSlots);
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

/**
 * Switches today's active meal plan (or clears it to `null`), replacing untouched `fromPlan`
 * items with the newly chosen plan's items while preserving manually logged foods and extra meals.
 */
export async function selectMealPlanForToday(
  dateKey: string,
  mealPlanId: string | null,
  database: WTrackDatabase = db,
): Promise<TodayMealsSnapshot> {
  await database.transaction(
    'rw',
    database.dailyMealLogs,
    database.dailyMealSlots,
    database.mealPlans,
    async () => {
      const log = await database.dailyMealLogs.where('date').equals(dateKey).first();
      if (!log) {
        throw new Error('Daily meal log not found.');
      }

      const nextPlan = mealPlanId ? await database.mealPlans.get(mealPlanId) : undefined;
      if (mealPlanId && !nextPlan) {
        throw new Error('Selected meal plan not found.');
      }

      const now = new Date().toISOString();
      await database.dailyMealLogs.put({
        ...log,
        mealPlanId: nextPlan?.id ?? null,
        isManualPlanOverride: true,
        updatedAt: now,
      });

      const slots = await database.dailyMealSlots
        .where('dailyMealLogId')
        .equals(log.id)
        .toArray();

      const updatedSlots = slots.map((slot) => {
        if (slot.isExtra) return slot;
        const manualItems = slot.items.filter((item) => !item.fromPlan);
        const planItems = nextPlan ? buildPlanLoggedItems(nextPlan, slot.slotType) : [];
        return {
          ...slot,
          items: [...planItems, ...manualItems],
          updatedAt: now,
        };
      });

      await database.dailyMealSlots.bulkPut(updatedSlots);
    },
  );

  return resolveAndSyncTodayMealLog(dateKey, database);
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

export async function updateDailySlotFoodServings(
  slotId: string,
  itemId: string,
  servings: number,
  database: WTrackDatabase = db,
): Promise<DailyMealSlot> {
  const validServings = validateServings(servings);

  return database.transaction('rw', database.dailyMealSlots, async () => {
    const slot = await database.dailyMealSlots.get(slotId);
    if (!slot) throw new Error('Meal slot not found.');

    const updatedItems = slot.items.map((item) => {
      if (item.id !== itemId) return item;
      const ratio = item.servings > 0 ? validServings / item.servings : validServings;
      return {
        ...item,
        servings: validServings,
        calories: Math.round(item.calories * ratio),
        proteinGrams: Math.round(item.proteinGrams * ratio * 10) / 10,
        carbsGrams: Math.round(item.carbsGrams * ratio * 10) / 10,
        fatGrams: Math.round(item.fatGrams * ratio * 10) / 10,
      };
    });

    const updated: DailyMealSlot = {
      ...slot,
      items: updatedItems,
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
  database: WTrackDatabase = db,
): Promise<DailyMealSlot> {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error('Meal title is required.');
  }
  if (trimmed.length > MAX_EXTRA_MEAL_TITLE_LENGTH) {
    throw new Error(`Meal title must be at most ${MAX_EXTRA_MEAL_TITLE_LENGTH} characters.`);
  }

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
      slotType: 'extra',
      title: trimmed,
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
      throw new Error('Standard meal slots cannot be deleted.');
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
