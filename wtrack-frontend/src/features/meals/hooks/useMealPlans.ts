import { useCallback, useEffect, useState } from 'react';
import {
  addFoodToMealPlanSlot,
  createFood,
  createMealPlanRecord,
  deleteMealPlanRecord,
  getAllFoods,
  getAllMealPlans,
  getSplitState,
  removeFoodFromMealPlanSlot,
  updateMealPlanItemServings,
  updateMealPlanName,
  type CreateFoodInput,
  type FoodItem,
  type MealPlan,
  type SplitDay,
  type StandardMealSlotType,
  type WTrackDatabase,
} from '../../../database/index.ts';

export interface UseMealPlansResult {
  mealPlans: MealPlan[];
  foods: FoodItem[];
  splitDays: SplitDay[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createPlan: (name: string) => Promise<MealPlan>;
  renamePlan: (id: string, name: string) => Promise<MealPlan>;
  deletePlan: (id: string) => Promise<void>;
  addFoodToSlot: (
    planId: string,
    slotType: StandardMealSlotType,
    foodId: string,
    servings: number,
  ) => Promise<MealPlan>;
  updateItemServings: (
    planId: string,
    slotType: StandardMealSlotType,
    itemId: string,
    servings: number,
  ) => Promise<MealPlan>;
  removeFoodFromSlot: (
    planId: string,
    slotType: StandardMealSlotType,
    itemId: string,
  ) => Promise<MealPlan>;
  quickCreateFood: (input: CreateFoodInput) => Promise<FoodItem>;
}

export function useMealPlans(database?: WTrackDatabase): UseMealPlansResult {
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [splitDays, setSplitDays] = useState<SplitDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [plans, foodList, split] = await Promise.all([
        getAllMealPlans(database),
        getAllFoods(database),
        getSplitState(database),
      ]);
      setMealPlans(plans);
      setFoods(foodList);
      setSplitDays(split.days);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load meal plans.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createPlan = useCallback(
    async (name: string) => {
      const created = await createMealPlanRecord(name, database);
      await refresh();
      return created;
    },
    [database, refresh],
  );

  const renamePlan = useCallback(
    async (id: string, name: string) => {
      const updated = await updateMealPlanName(id, name, database);
      await refresh();
      return updated;
    },
    [database, refresh],
  );

  const deletePlan = useCallback(
    async (id: string) => {
      await deleteMealPlanRecord(id, database);
      await refresh();
    },
    [database, refresh],
  );

  const addFoodToSlot = useCallback(
    async (planId: string, slotType: StandardMealSlotType, foodId: string, servings: number) => {
      const updated = await addFoodToMealPlanSlot(planId, slotType, foodId, servings, database);
      await refresh();
      return updated;
    },
    [database, refresh],
  );

  const updateItemServings = useCallback(
    async (planId: string, slotType: StandardMealSlotType, itemId: string, servings: number) => {
      const updated = await updateMealPlanItemServings(planId, slotType, itemId, servings, database);
      await refresh();
      return updated;
    },
    [database, refresh],
  );

  const removeFoodFromSlot = useCallback(
    async (planId: string, slotType: StandardMealSlotType, itemId: string) => {
      const updated = await removeFoodFromMealPlanSlot(planId, slotType, itemId, database);
      await refresh();
      return updated;
    },
    [database, refresh],
  );

  const quickCreateFood = useCallback(
    async (input: CreateFoodInput) => {
      const created = await createFood(input, database);
      const nextFoods = await getAllFoods(database);
      setFoods(nextFoods);
      return created;
    },
    [database],
  );

  return {
    mealPlans,
    foods,
    splitDays,
    loading,
    error,
    refresh,
    createPlan,
    renamePlan,
    deletePlan,
    addFoodToSlot,
    updateItemServings,
    removeFoodFromSlot,
    quickCreateFood,
  };
}
