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

export interface MealPlan {
  id: string;
  name: string;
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
