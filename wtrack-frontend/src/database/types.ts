import type {
  ACTIVE_NUTRITION_GOALS_ID,
  STANDARD_MEAL_SLOTS,
} from '../constants/nutrition.constants.ts';
import type { ACTIVE_SPLIT_CONFIG_ID } from '../constants/split.constants.ts';

export type SplitDayType = 'workout' | 'rest';

export interface Exercise {
  id: string;
  name: string;
  notes: string;
  defaultSets: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateExerciseInput {
  name: string;
  notes?: string;
  defaultSets: number;
}

export interface UpdateExerciseInput {
  name?: string;
  notes?: string;
  defaultSets?: number;
}

export interface SplitDayExercise {
  id: string;
  exerciseId: string;
  sets: number;
  order: number;
}

export interface SplitDay {
  id: string;
  dayIndex: number;
  name: string;
  type: SplitDayType;
  exercises: SplitDayExercise[];
  mealPlanId: string | null;
  updatedAt: string;
}

export interface SplitConfig {
  id: typeof ACTIVE_SPLIT_CONFIG_ID;
  cycleLength: number;
  /** Local calendar date key (`YYYY-MM-DD`) anchoring Day 1 of the repeating cycle. */
  cycleStartDate: string;
  updatedAt: string;
}

export type StandardMealSlotType = (typeof STANDARD_MEAL_SLOTS)[number]['slotType'];
export type DailyMealSlotType = StandardMealSlotType | 'extra';

export interface FoodItem {
  id: string;
  name: string;
  servingSize: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFoodInput {
  name: string;
  servingSize: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}

export interface UpdateFoodInput {
  name?: string;
  servingSize?: string;
  calories?: number;
  proteinGrams?: number;
  carbsGrams?: number;
  fatGrams?: number;
}

export interface MealPlanFoodItem {
  id: string;
  foodId: string;
  foodName: string;
  servingSize: string;
  servings: number;
  caloriesPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
  order: number;
}

export interface MealPlanSlot {
  slotType: StandardMealSlotType;
  items: MealPlanFoodItem[];
}

export interface MealPlan {
  id: string;
  name: string;
  slots: MealPlanSlot[];
  createdAt: string;
  updatedAt: string;
}

export interface NutritionGoals {
  id: typeof ACTIVE_NUTRITION_GOALS_ID;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  updatedAt: string;
}

export interface LoggedFoodItem {
  id: string;
  foodId: string | null;
  foodName: string;
  servingSize: string;
  servings: number;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fromPlan: boolean;
}

export interface DailyMealLog {
  id: string;
  /** Normalized local calendar date key (`YYYY-MM-DD`), unique per day. */
  date: string;
  mealPlanId: string | null;
  isManualPlanOverride: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DailyMealSlot {
  id: string;
  dailyMealLogId: string;
  slotType: DailyMealSlotType;
  title: string;
  orderIndex: number;
  isExtra: boolean;
  isCompleted: boolean;
  items: LoggedFoodItem[];
  createdAt: string;
  updatedAt: string;
}

export interface SplitState {
  cycleLength: number;
  cycleStartDate: string | null;
  days: SplitDay[];
}

export interface UpdateSplitDayInput {
  name?: string;
  type?: SplitDayType;
  exercises?: SplitDayExercise[];
  mealPlanId?: string | null;
}

export interface AddSplitDayInput {
  name?: string;
  type?: SplitDayType;
  mealPlanId?: string | null;
}

export interface WorkoutSession {
  id: string;
  /** Normalized local calendar date key (`YYYY-MM-DD`), unique per day. */
  date: string;
  workoutName: string;
  weekdayIndex: number;
  splitDayId: string | null;
  cycleDayIndex: number | null;
  isManualRoutineOverride: boolean;
  isRestOverride: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExerciseSession {
  id: string;
  workoutSessionId: string;
  exerciseId: string;
  exerciseName: string;
  defaultSets: number;
  orderIndex: number;
  isExtra: boolean;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutSet {
  id: string;
  exerciseSessionId: string;
  setNumber: number;
  weightKg: number;
  reps: number;
  completedAt: string;
  updatedAt: string;
}

export interface ExerciseHistorySession {
  workoutSessionId: string;
  date: string;
  sets: WorkoutSet[];
}

export interface BodyStatCheckIn {
  id: string;
  /** Local calendar date key (`YYYY-MM-DD`). */
  date: string;
  bodyWeightKg: number;
  bodyFatPercent: number | null;
  neckCm: number | null;
  chestCm: number | null;
  bellyCm: number | null;
  waistCm: number | null;
  hipCm: number | null;
  leftArmCm: number | null;
  rightArmCm: number | null;
  leftThighCm: number | null;
  rightThighCm: number | null;
  targetWeightKg: number | null;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBodyStatInput {
  date: string;
  bodyWeightKg: number;
  bodyFatPercent?: number | null;
  neckCm?: number | null;
  chestCm?: number | null;
  bellyCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
  leftArmCm?: number | null;
  rightArmCm?: number | null;
  leftThighCm?: number | null;
  rightThighCm?: number | null;
  targetWeightKg?: number | null;
  note?: string;
}

export type UpdateBodyStatInput = Partial<CreateBodyStatInput>;
