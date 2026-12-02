import { useCallback, useEffect, useState } from 'react';
import {
  addExtraMealSlot,
  addFoodToDailySlot,
  createFood,
  deleteExtraMealSlot,
  removeFoodFromDailySlot,
  resolveAndSyncTodayMealLog,
  saveNutritionGoals,
  selectMealPlanForToday,
  toggleDailySlotCompletion,
  updateDailySlotFoodServings,
  type CreateFoodInput,
  type FoodItem,
  type TodayMealsSnapshot,
  type UpdateNutritionGoalsInput,
  type WTrackDatabase,
} from '../../../database/index.ts';
import { toLocalDateKey } from '../../../utils/date.ts';

export interface UseTodayMealsResult {
  snapshot: TodayMealsSnapshot | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  selectMealPlan: (mealPlanId: string | null) => Promise<void>;
  addFoodToSlot: (slotId: string, foodId: string, servings: number) => Promise<void>;
  updateFoodServings: (slotId: string, itemId: string, servings: number) => Promise<void>;
  removeFoodFromSlot: (slotId: string, itemId: string) => Promise<void>;
  setSlotCompleted: (slotId: string, isCompleted: boolean) => Promise<void>;
  addExtraMeal: (title: string) => Promise<void>;
  deleteExtraMeal: (slotId: string) => Promise<void>;
  updateGoals: (input: UpdateNutritionGoalsInput) => Promise<void>;
  quickCreateFood: (input: CreateFoodInput) => Promise<FoodItem>;
}

export function useTodayMeals(
  dateKey?: string,
  database?: WTrackDatabase,
): UseTodayMealsResult {
  const effectiveDate = dateKey ?? toLocalDateKey(new Date());
  const [snapshot, setSnapshot] = useState<TodayMealsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSnapshot = useCallback(
    async (showLoading: boolean) => {
      if (showLoading) setLoading(true);
      setError(null);
      try {
        const next = await resolveAndSyncTodayMealLog(effectiveDate, database);
        setSnapshot(next);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load today meals.');
      } finally {
        if (showLoading) setLoading(false);
      }
    },
    [effectiveDate, database],
  );

  useEffect(() => {
    void loadSnapshot(true);
  }, [loadSnapshot]);

  const refresh = useCallback(async () => {
    await loadSnapshot(false);
  }, [loadSnapshot]);

  const selectMealPlan = useCallback(
    async (mealPlanId: string | null) => {
      const next = await selectMealPlanForToday(effectiveDate, mealPlanId, database);
      setSnapshot(next);
    },
    [effectiveDate, database],
  );

  const addFoodToSlot = useCallback(
    async (slotId: string, foodId: string, servings: number) => {
      await addFoodToDailySlot(slotId, foodId, servings, database);
      await loadSnapshot(false);
    },
    [database, loadSnapshot],
  );

  const updateFoodServings = useCallback(
    async (slotId: string, itemId: string, servings: number) => {
      await updateDailySlotFoodServings(slotId, itemId, servings, database);
      await loadSnapshot(false);
    },
    [database, loadSnapshot],
  );

  const removeFoodFromSlot = useCallback(
    async (slotId: string, itemId: string) => {
      await removeFoodFromDailySlot(slotId, itemId, database);
      await loadSnapshot(false);
    },
    [database, loadSnapshot],
  );

  const setSlotCompleted = useCallback(
    async (slotId: string, isCompleted: boolean) => {
      const updated = await toggleDailySlotCompletion(slotId, isCompleted, database);
      setSnapshot((prev) =>
        prev
          ? {
              ...prev,
              slots: prev.slots.map((slot) => (slot.id === updated.id ? updated : slot)),
            }
          : prev,
      );
    },
    [database],
  );

  const addExtraMeal = useCallback(
    async (title: string) => {
      if (!snapshot?.log) return;
      await addExtraMealSlot(snapshot.log.id, title, database);
      await loadSnapshot(false);
    },
    [snapshot, database, loadSnapshot],
  );

  const deleteExtraMeal = useCallback(
    async (slotId: string) => {
      await deleteExtraMealSlot(slotId, database);
      await loadSnapshot(false);
    },
    [database, loadSnapshot],
  );

  const updateGoals = useCallback(
    async (input: UpdateNutritionGoalsInput) => {
      const nextGoals = await saveNutritionGoals(input, database);
      setSnapshot((prev) => (prev ? { ...prev, goals: nextGoals } : prev));
    },
    [database],
  );

  const quickCreateFood = useCallback(
    async (input: CreateFoodInput) => {
      const created = await createFood(input, database);
      await loadSnapshot(false);
      return created;
    },
    [database, loadSnapshot],
  );

  return {
    snapshot,
    loading,
    error,
    refresh,
    selectMealPlan,
    addFoodToSlot,
    updateFoodServings,
    removeFoodFromSlot,
    setSlotCompleted,
    addExtraMeal,
    deleteExtraMeal,
    updateGoals,
    quickCreateFood,
  };
}
