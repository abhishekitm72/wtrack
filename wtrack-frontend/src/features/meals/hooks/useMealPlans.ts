import { useCallback, useEffect, useState } from 'react';
import {
  addFoodToMealPlanSlot,
  addMealSlotToPlan,
  createFood,
  createMealPlanRecord,
  deleteMealPlanRecord,
  deleteMealSlotFromPlan,
  getAllFoods,
  getAllMealPlans,
  getSplitState,
  removeFoodFromMealPlanSlot,
  reorderMealSlotsInPlan,
  updateMealPlanName,
  updateMealSlotInPlan,
  type AddMealPlanSlotInput,
  type CreateFoodInput,
  type FoodItem,
  type MealPlan,
  type MealPlanSlot,
  type SplitDay,
  type UpdateMealPlanSlotInput,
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
  addMealSlot: (planId: string, input: AddMealPlanSlotInput) => Promise<MealPlanSlot>;
  updateMealSlot: (
    planId: string,
    slotId: string,
    patch: UpdateMealPlanSlotInput,
  ) => Promise<MealPlan>;
  reorderMealSlots: (planId: string, orderedSlotIds: string[]) => Promise<MealPlan>;
  deleteMealSlot: (planId: string, slotId: string) => Promise<MealPlan>;
  addFoodToSlot: (
    planId: string,
    slotId: string,
    foodId: string,
    servings: number,
  ) => Promise<MealPlan>;
  removeFoodFromSlot: (planId: string, slotId: string, itemId: string) => Promise<MealPlan>;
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

  const addMealSlot = useCallback(
    async (planId: string, input: AddMealPlanSlotInput) => {
      const { slot } = await addMealSlotToPlan(planId, input, database);
      await refresh();
      return slot;
    },
    [database, refresh],
  );

  const updateMealSlot = useCallback(
    async (planId: string, slotId: string, patch: UpdateMealPlanSlotInput) => {
      const updated = await updateMealSlotInPlan(planId, slotId, patch, database);
      await refresh();
      return updated;
    },
    [database, refresh],
  );

  const reorderMealSlots = useCallback(
    async (planId: string, orderedSlotIds: string[]) => {
      const updated = await reorderMealSlotsInPlan(planId, orderedSlotIds, database);
      await refresh();
      return updated;
    },
    [database, refresh],
  );

  const deleteMealSlot = useCallback(
    async (planId: string, slotId: string) => {
      const updated = await deleteMealSlotFromPlan(planId, slotId, database);
      await refresh();
      return updated;
    },
    [database, refresh],
  );

  const addFoodToSlot = useCallback(
    async (planId: string, slotId: string, foodId: string, servings: number) => {
      const updated = await addFoodToMealPlanSlot(planId, slotId, foodId, servings, database);
      await refresh();
      return updated;
    },
    [database, refresh],
  );

  const removeFoodFromSlot = useCallback(
    async (planId: string, slotId: string, itemId: string) => {
      const updated = await removeFoodFromMealPlanSlot(planId, slotId, itemId, database);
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
    addMealSlot,
    updateMealSlot,
    reorderMealSlots,
    deleteMealSlot,
    addFoodToSlot,
    removeFoodFromSlot,
    quickCreateFood,
  };
}
