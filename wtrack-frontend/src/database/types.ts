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
