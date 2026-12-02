import { useCallback, useEffect, useState } from 'react';
import {
  addExtraMealSlot,
  addFoodToDailySlot,
  createFood,
  deleteExtraMealSlot,
  removeFoodFromDailySlot,
  resolveAndSyncTodayMealLog,
  toggleDailySlotCompletion,
  type CreateFoodInput,
  type FoodItem,
  type TodayMealsSnapshot,
  type WTrackDatabase,
} from '../../../database/index.ts';
import { toLocalDateKey } from '../../../utils/date.ts';

export interface UseTodayMealsResult {
  snapshot: TodayMealsSnapshot | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addFoodToSlot: (slotId: string, foodId: string, servings: number) => Promise<void>;
  removeFoodFromSlot: (slotId: string, itemId: string) => Promise<void>;
  setSlotCompleted: (slotId: string, isCompleted: boolean) => Promise<void>;
  addExtraMeal: (title: string, time?: string) => Promise<void>;
  deleteExtraMeal: (slotId: string) => Promise<void>;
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

  const addFoodToSlot = useCallback(
    async (slotId: string, foodId: string, servings: number) => {
      await addFoodToDailySlot(slotId, foodId, servings, database);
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
    async (title: string, time: string = '') => {
      if (!snapshot?.log) return;
      await addExtraMealSlot(snapshot.log.id, title, time, database);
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
    addFoodToSlot,
    removeFoodFromSlot,
    setSlotCompleted,
    addExtraMeal,
    deleteExtraMeal,
    quickCreateFood,
  };
}
