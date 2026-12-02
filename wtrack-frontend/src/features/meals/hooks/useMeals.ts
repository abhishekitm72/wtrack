import { useCallback, useEffect, useState } from 'react';
import {
  addFoodToMeal,
  createFood,
  createMeal,
  deleteMeal,
  getAllFoods,
  getAllMeals,
  removeFoodFromMeal,
  reorderMeals,
  updateMeal,
  updateMealFoodServings,
  type CreateFoodInput,
  type CreateMealInput,
  type FoodItem,
  type MealTemplate,
  type UpdateMealInput,
  type WTrackDatabase,
} from '../../../database/index.ts';

export interface UseMealsResult {
  meals: MealTemplate[];
  foods: FoodItem[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addMeal: (input: CreateMealInput) => Promise<MealTemplate>;
  saveMeal: (mealId: string, patch: UpdateMealInput) => Promise<MealTemplate>;
  moveMeals: (orderedIds: string[]) => Promise<MealTemplate[]>;
  removeMeal: (mealId: string) => Promise<void>;
  addFood: (mealId: string, foodId: string, servings: number) => Promise<MealTemplate>;
  updateFoodServings: (
    mealId: string,
    itemId: string,
    servings: number,
  ) => Promise<MealTemplate>;
  removeFood: (mealId: string, itemId: string) => Promise<MealTemplate>;
  quickCreateFood: (input: CreateFoodInput) => Promise<FoodItem>;
}

export function useMeals(database?: WTrackDatabase): UseMealsResult {
  const [meals, setMeals] = useState<MealTemplate[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextMeals, nextFoods] = await Promise.all([
        getAllMeals(database),
        getAllFoods(database),
      ]);
      setMeals(nextMeals);
      setFoods(nextFoods);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load meals.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addMeal = useCallback(
    async (input: CreateMealInput) => {
      const created = await createMeal(input, database);
      setMeals(await getAllMeals(database));
      return created;
    },
    [database],
  );

  const saveMeal = useCallback(
    async (mealId: string, patch: UpdateMealInput) => {
      const updated = await updateMeal(mealId, patch, database);
      setMeals(await getAllMeals(database));
      return updated;
    },
    [database],
  );

  const moveMeals = useCallback(
    async (orderedIds: string[]) => {
      const reordered = await reorderMeals(orderedIds, database);
      setMeals(reordered);
      return reordered;
    },
    [database],
  );

  const removeMeal = useCallback(
    async (mealId: string) => {
      await deleteMeal(mealId, database);
      setMeals(await getAllMeals(database));
    },
    [database],
  );

  const addFood = useCallback(
    async (mealId: string, foodId: string, servings: number) => {
      const updated = await addFoodToMeal(mealId, foodId, servings, database);
      setMeals(await getAllMeals(database));
      return updated;
    },
    [database],
  );

  const updateFoodServings = useCallback(
    async (mealId: string, itemId: string, servings: number) => {
      const updated = await updateMealFoodServings(mealId, itemId, servings, database);
      setMeals(await getAllMeals(database));
      return updated;
    },
    [database],
  );

  const removeFood = useCallback(
    async (mealId: string, itemId: string) => {
      const updated = await removeFoodFromMeal(mealId, itemId, database);
      setMeals(await getAllMeals(database));
      return updated;
    },
    [database],
  );

  const quickCreateFood = useCallback(
    async (input: CreateFoodInput) => {
      const created = await createFood(input, database);
      setFoods(await getAllFoods(database));
      return created;
    },
    [database],
  );

  return {
    meals,
    foods,
    loading,
    error,
    refresh,
    addMeal,
    saveMeal,
    moveMeals,
    removeMeal,
    addFood,
    updateFoodServings,
    removeFood,
    quickCreateFood,
  };
}
