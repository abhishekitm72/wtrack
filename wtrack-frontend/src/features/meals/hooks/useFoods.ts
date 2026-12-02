import { useCallback, useEffect, useState } from 'react';
import {
  createFood,
  deleteFood,
  getAllFoods,
  getFoodUsageCount,
  updateFood,
  type CreateFoodInput,
  type FoodItem,
  type UpdateFoodInput,
  type WTrackDatabase,
} from '../../../database/index.ts';

export interface UseFoodsResult {
  foods: FoodItem[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addFood: (input: CreateFoodInput) => Promise<FoodItem>;
  editFood: (id: string, patch: UpdateFoodInput) => Promise<FoodItem>;
  removeFood: (id: string) => Promise<void>;
  checkUsageCount: (id: string) => Promise<number>;
}

export function useFoods(database?: WTrackDatabase): UseFoodsResult {
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getAllFoods(database);
      setFoods(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load food library.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addFood = useCallback(
    async (input: CreateFoodInput) => {
      const created = await createFood(input, database);
      await refresh();
      return created;
    },
    [database, refresh],
  );

  const editFood = useCallback(
    async (id: string, patch: UpdateFoodInput) => {
      const updated = await updateFood(id, patch, database);
      await refresh();
      return updated;
    },
    [database, refresh],
  );

  const removeFood = useCallback(
    async (id: string) => {
      await deleteFood(id, database);
      await refresh();
    },
    [database, refresh],
  );

  const checkUsageCount = useCallback(
    async (id: string) => getFoodUsageCount(id, database),
    [database],
  );

  return {
    foods,
    loading,
    error,
    refresh,
    addFood,
    editFood,
    removeFood,
    checkUsageCount,
  };
}
