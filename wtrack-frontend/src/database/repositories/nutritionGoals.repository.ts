import {
  ACTIVE_NUTRITION_GOALS_ID,
  DEFAULT_CALORIE_GOAL,
  DEFAULT_CARBS_GOAL_G,
  DEFAULT_FAT_GOAL_G,
  DEFAULT_PROTEIN_GOAL_G,
  MAX_CALORIE_GOAL,
  MAX_MACRO_GOAL_G,
  MIN_NUTRITION_GOAL,
} from '../../constants/nutrition.constants.ts';
import { db, type WTrackDatabase } from '../db.ts';
import type { NutritionGoals } from '../types.ts';

export interface UpdateNutritionGoalsInput {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}

export function createDefaultNutritionGoals(): NutritionGoals {
  return {
    id: ACTIVE_NUTRITION_GOALS_ID,
    calories: DEFAULT_CALORIE_GOAL,
    proteinGrams: DEFAULT_PROTEIN_GOAL_G,
    carbsGrams: DEFAULT_CARBS_GOAL_G,
    fatGrams: DEFAULT_FAT_GOAL_G,
    updatedAt: new Date().toISOString(),
  };
}

export async function getNutritionGoals(
  database: WTrackDatabase = db,
): Promise<NutritionGoals> {
  const existing = await database.nutritionGoals.get(ACTIVE_NUTRITION_GOALS_ID);
  return existing ?? createDefaultNutritionGoals();
}

export async function saveNutritionGoals(
  input: UpdateNutritionGoalsInput,
  database: WTrackDatabase = db,
): Promise<NutritionGoals> {
  if (!Number.isFinite(input.calories) || input.calories < MIN_NUTRITION_GOAL || input.calories > MAX_CALORIE_GOAL) {
    throw new Error(`Calorie goal must be between ${MIN_NUTRITION_GOAL} and ${MAX_CALORIE_GOAL}.`);
  }
  if (!Number.isFinite(input.proteinGrams) || input.proteinGrams < MIN_NUTRITION_GOAL || input.proteinGrams > MAX_MACRO_GOAL_G) {
    throw new Error(`Protein goal must be between ${MIN_NUTRITION_GOAL} and ${MAX_MACRO_GOAL_G}g.`);
  }
  if (!Number.isFinite(input.carbsGrams) || input.carbsGrams < MIN_NUTRITION_GOAL || input.carbsGrams > MAX_MACRO_GOAL_G) {
    throw new Error(`Carbs goal must be between ${MIN_NUTRITION_GOAL} and ${MAX_MACRO_GOAL_G}g.`);
  }
  if (!Number.isFinite(input.fatGrams) || input.fatGrams < MIN_NUTRITION_GOAL || input.fatGrams > MAX_MACRO_GOAL_G) {
    throw new Error(`Fat goal must be between ${MIN_NUTRITION_GOAL} and ${MAX_MACRO_GOAL_G}g.`);
  }

  const goals: NutritionGoals = {
    id: ACTIVE_NUTRITION_GOALS_ID,
    calories: Math.round(input.calories),
    proteinGrams: Math.round(input.proteinGrams),
    carbsGrams: Math.round(input.carbsGrams),
    fatGrams: Math.round(input.fatGrams),
    updatedAt: new Date().toISOString(),
  };

  await database.nutritionGoals.put(goals);
  return goals;
}
