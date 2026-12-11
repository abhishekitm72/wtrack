import type { ACTIVE_NUTRITION_GOALS_ID } from '../constants/nutrition.constants.ts';
import type {
  ACTIVE_BODY_STATS_GOALS_ID,
  ACTIVE_USER_PROFILE_ID,
} from '../constants/profile.constants.ts';
import type { ACTIVE_SPLIT_CONFIG_ID } from '../constants/split.constants.ts';

export type SplitDayType = 'workout' | 'rest';

export interface Exercise {
  id: string;
  name: string;
  notes: string;
  defaultSets: number;
  repRange?: string;
  /** How much the weight moves per ± tap and per progression: 2.5 or 5 kg. Missing means 2.5. */
  weightStepKg?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateExerciseInput {
  name: string;
  notes?: string;
  defaultSets: number;
  repRange?: string;
  weightStepKg?: number;
}

export interface UpdateExerciseInput {
  name?: string;
  notes?: string;
  defaultSets?: number;
  repRange?: string;
  weightStepKg?: number;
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

export interface MealFoodItem {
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

export interface MealTemplate {
  id: string;
  title: string;
  /** Optional 24-hour local meal time (`HH:mm`), or empty string when unset. */
  time: string;
  order: number;
  items: MealFoodItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateMealInput {
  title: string;
  time?: string;
}

export interface UpdateMealInput {
  title?: string;
  time?: string;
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
  planSlotId: string | null;
  title: string;
  /** Optional 24-hour local meal time (`HH:mm`), or empty string when unset. */
  time: string;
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
}

export interface AddSplitDayInput {
  name?: string;
  type?: SplitDayType;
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

export interface UserProfile {
  id: typeof ACTIVE_USER_PROFILE_ID;
  name: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  age: number | null;
  heightCm?: number | null;
  mobileNumber: string;
  email: string;
  /** When the starter library was added to this account; set once, never cleared. */
  starterLibraryAddedAt?: string | null;
  updatedAt: string;
}

export interface UpdateUserProfileInput {
  name: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  age?: number | null;
  heightCm?: number | null;
  mobileNumber: string;
  email: string;
}

export interface BodyStatsGoals {
  id: typeof ACTIVE_BODY_STATS_GOALS_ID;
  targetWeightKg: number | null;
  targetBodyFatPercent: number | null;
  targetWaistCm: number | null;
  targetChestCm: number | null;
  targetArmCm: number | null;
  targetThighCm: number | null;
  updatedAt: string;
}

export interface UpdateBodyStatsGoalsInput {
  targetWeightKg: number | null;
  targetBodyFatPercent: number | null;
  targetWaistCm: number | null;
  targetChestCm: number | null;
  targetArmCm: number | null;
  targetThighCm: number | null;
}

/** The tables whose records sync with the cloud one record at a time (see sync.service.ts). */
export type SyncTable =
  | 'exercises'
  | 'foods'
  | 'meals'
  | 'bodyStats'
  | 'workoutSessions'
  | 'exerciseSessions'
  | 'workoutSets'
  | 'dailyMealLogs'
  | 'dailyMealSlots';

/**
 * A local record that an item was deleted, kept until the deletion has been
 * pushed to the cloud. Keyed by `${table}:${id}`.
 */
export interface SyncDeletion {
  key: string;
  table: SyncTable;
  id: string;
  deletedAt: string;
}
