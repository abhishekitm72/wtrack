import {
  KCAL_PER_GRAM_CARBS,
  KCAL_PER_GRAM_FAT,
  KCAL_PER_GRAM_PROTEIN,
  MAX_FOOD_CALORIES,
  MAX_FOOD_MACRO_G,
  MAX_FOOD_NAME_LENGTH,
  MAX_SERVING_SIZE_LENGTH,
  MIN_FOOD_MACRO,
} from '../../../constants/nutrition.constants.ts';
import type {
  DailyMealSlot,
  FoodItem,
  LoggedFoodItem,
  MealPlan,
  MealPlanFoodItem,
  MealPlanSlot,
  NutritionGoals,
} from '../../../database/types.ts';

export interface MacroTotals {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}

export interface MealPlanSummary extends MacroTotals {
  foodCount: number;
}

export interface DailyNutritionSummary {
  totals: MacroTotals;
  remainingCalories: number;
  caloriePercent: number;
  proteinPercent: number;
  carbsPercent: number;
  fatPercent: number;
  completedSlots: number;
  totalSlots: number;
}

export interface FoodFormValues {
  name: string;
  servingSize: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}

export interface FoodFormErrors {
  name?: string;
  servingSize?: string;
  calories?: string;
  proteinGrams?: string;
  carbsGrams?: string;
  fatGrams?: string;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function calculateCaloriesFromMacros(
  proteinGrams: number,
  carbsGrams: number,
  fatGrams: number,
): number {
  return Math.round(
    proteinGrams * KCAL_PER_GRAM_PROTEIN +
      carbsGrams * KCAL_PER_GRAM_CARBS +
      fatGrams * KCAL_PER_GRAM_FAT,
  );
}

export function formatMealTime(time: string | undefined): string {
  const trimmed = (time ?? '').trim();
  if (!trimmed) return '';
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(trimmed);
  if (!match) return trimmed;
  const hours24 = Number(match[1]);
  const minutes = match[2];
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minutes} ${period}`;
}

export function scaleFoodMacros(
  food: Pick<FoodItem, 'calories' | 'proteinGrams' | 'carbsGrams' | 'fatGrams'>,
  servings: number,
): MacroTotals {
  return {
    calories: Math.round(food.calories * servings),
    proteinGrams: round1(food.proteinGrams * servings),
    carbsGrams: round1(food.carbsGrams * servings),
    fatGrams: round1(food.fatGrams * servings),
  };
}

export function scalePlanItemMacros(item: MealPlanFoodItem): MacroTotals {
  return {
    calories: Math.round(item.caloriesPerServing * item.servings),
    proteinGrams: round1(item.proteinPerServing * item.servings),
    carbsGrams: round1(item.carbsPerServing * item.servings),
    fatGrams: round1(item.fatPerServing * item.servings),
  };
}

export function sumPlanSlotMacros(slot: Pick<MealPlanSlot, 'items'>): MacroTotals {
  let calories = 0;
  let proteinGrams = 0;
  let carbsGrams = 0;
  let fatGrams = 0;

  for (const item of slot.items) {
    const scaled = scalePlanItemMacros(item);
    calories += scaled.calories;
    proteinGrams += scaled.proteinGrams;
    carbsGrams += scaled.carbsGrams;
    fatGrams += scaled.fatGrams;
  }

  return {
    calories: Math.round(calories),
    proteinGrams: round1(proteinGrams),
    carbsGrams: round1(carbsGrams),
    fatGrams: round1(fatGrams),
  };
}

export function sumLoggedItemMacros(items: readonly LoggedFoodItem[]): MacroTotals {
  let calories = 0;
  let proteinGrams = 0;
  let carbsGrams = 0;
  let fatGrams = 0;

  for (const item of items) {
    calories += item.calories;
    proteinGrams += item.proteinGrams;
    carbsGrams += item.carbsGrams;
    fatGrams += item.fatGrams;
  }

  return {
    calories: Math.round(calories),
    proteinGrams: round1(proteinGrams),
    carbsGrams: round1(carbsGrams),
    fatGrams: round1(fatGrams),
  };
}

export function computeMealPlanSummary(plan: MealPlan): MealPlanSummary {
  let foodCount = 0;
  let calories = 0;
  let proteinGrams = 0;
  let carbsGrams = 0;
  let fatGrams = 0;

  for (const slot of plan.slots ?? []) {
    for (const item of slot.items) {
      foodCount += 1;
      const scaled = scalePlanItemMacros(item);
      calories += scaled.calories;
      proteinGrams += scaled.proteinGrams;
      carbsGrams += scaled.carbsGrams;
      fatGrams += scaled.fatGrams;
    }
  }

  return {
    foodCount,
    calories: Math.round(calories),
    proteinGrams: round1(proteinGrams),
    carbsGrams: round1(carbsGrams),
    fatGrams: round1(fatGrams),
  };
}

function computePercent(actual: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.min(100, Math.round((actual / goal) * 100));
}

export function computeDailyNutritionSummary(
  slots: readonly DailyMealSlot[],
  goals: Pick<NutritionGoals, 'calories' | 'proteinGrams' | 'carbsGrams' | 'fatGrams'>,
): DailyNutritionSummary {
  const allItems = slots.flatMap((slot) => slot.items);
  const totals = sumLoggedItemMacros(allItems);
  const completedSlots = slots.filter((slot) => slot.isCompleted).length;

  return {
    totals,
    remainingCalories: Math.max(0, Math.round(goals.calories - totals.calories)),
    caloriePercent: computePercent(totals.calories, goals.calories),
    proteinPercent: computePercent(totals.proteinGrams, goals.proteinGrams),
    carbsPercent: computePercent(totals.carbsGrams, goals.carbsGrams),
    fatPercent: computePercent(totals.fatGrams, goals.fatGrams),
    completedSlots,
    totalSlots: slots.length,
  };
}

export function formatNumberCompact(value: number): string {
  const rounded = round1(value);
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(rounded);
}

export function filterFoods(foods: readonly FoodItem[], query: string): FoodItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...foods];
  }
  return foods.filter(
    (food) =>
      food.name.toLowerCase().includes(normalized) ||
      food.servingSize.toLowerCase().includes(normalized),
  );
}

export function validateFoodForm(values: FoodFormValues): FoodFormErrors {
  const errors: FoodFormErrors = {};
  const trimmedName = values.name.trim();
  const trimmedServing = values.servingSize.trim();

  if (!trimmedName) {
    errors.name = 'Food name is required.';
  } else if (trimmedName.length > MAX_FOOD_NAME_LENGTH) {
    errors.name = `Food name must be at most ${MAX_FOOD_NAME_LENGTH} characters.`;
  }

  if (!trimmedServing) {
    errors.servingSize = 'Serving size is required (e.g., 100 g or 1 scoop).';
  } else if (trimmedServing.length > MAX_SERVING_SIZE_LENGTH) {
    errors.servingSize = `Serving size must be at most ${MAX_SERVING_SIZE_LENGTH} characters.`;
  }

  if (
    !Number.isFinite(values.calories) ||
    values.calories < MIN_FOOD_MACRO ||
    values.calories > MAX_FOOD_CALORIES
  ) {
    errors.calories = `Calories must be between ${MIN_FOOD_MACRO} and ${MAX_FOOD_CALORIES}.`;
  }
  if (
    !Number.isFinite(values.proteinGrams) ||
    values.proteinGrams < MIN_FOOD_MACRO ||
    values.proteinGrams > MAX_FOOD_MACRO_G
  ) {
    errors.proteinGrams = `Protein must be between ${MIN_FOOD_MACRO} and ${MAX_FOOD_MACRO_G}g.`;
  }
  if (
    !Number.isFinite(values.carbsGrams) ||
    values.carbsGrams < MIN_FOOD_MACRO ||
    values.carbsGrams > MAX_FOOD_MACRO_G
  ) {
    errors.carbsGrams = `Carbs must be between ${MIN_FOOD_MACRO} and ${MAX_FOOD_MACRO_G}g.`;
  }
  if (
    !Number.isFinite(values.fatGrams) ||
    values.fatGrams < MIN_FOOD_MACRO ||
    values.fatGrams > MAX_FOOD_MACRO_G
  ) {
    errors.fatGrams = `Fat must be between ${MIN_FOOD_MACRO} and ${MAX_FOOD_MACRO_G}g.`;
  }

  return errors;
}

export function hasFoodFormErrors(errors: FoodFormErrors): boolean {
  return Boolean(
    errors.name ||
      errors.servingSize ||
      errors.calories ||
      errors.proteinGrams ||
      errors.carbsGrams ||
      errors.fatGrams,
  );
}
