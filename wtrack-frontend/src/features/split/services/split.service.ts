import {
  MAX_SPLIT_CYCLE_DAYS,
  MIN_SPLIT_CYCLE_DAYS,
} from '../../../constants/split.constants.ts';
import type {
  Exercise,
  MealPlan,
  SplitDay,
  SplitDayExercise,
} from '../../../database/index.ts';
import type { AppSelectOption } from '../../../components/index.ts';

export const NO_MEAL_PLAN_VALUE = '__none__';

export interface SplitSummary {
  totalDays: number;
  workoutDays: number;
  restDays: number;
  totalExercisesAssigned: number;
}

export interface ResolvedDayExercise {
  assignment: SplitDayExercise;
  exercise: Exercise | undefined;
}

export function getSplitDayNumberLabel(dayIndex: number): string {
  return `Day ${dayIndex + 1}`;
}

export function getSplitDayDisplayName(day: SplitDay): string {
  if (day.name.trim()) {
    return day.name.trim();
  }
  return day.type === 'rest' ? 'Rest Day' : `Workout Day ${day.dayIndex + 1}`;
}

export function getSplitSummary(days: readonly SplitDay[]): SplitSummary {
  let workoutDays = 0;
  let restDays = 0;
  let totalExercisesAssigned = 0;

  for (const day of days) {
    if (day.type === 'rest') {
      restDays += 1;
    } else {
      workoutDays += 1;
      totalExercisesAssigned += day.exercises.length;
    }
  }

  return {
    totalDays: days.length,
    workoutDays,
    restDays,
    totalExercisesAssigned,
  };
}

export function moveItem<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function validateCycleLengthInput(value: number): string | null {
  if (!Number.isInteger(value) || value < MIN_SPLIT_CYCLE_DAYS || value > MAX_SPLIT_CYCLE_DAYS) {
    return `Cycle length must be between ${MIN_SPLIT_CYCLE_DAYS} and ${MAX_SPLIT_CYCLE_DAYS} days.`;
  }
  return null;
}

export function buildMealPlanOptions(mealPlans: readonly MealPlan[]): AppSelectOption[] {
  return [
    { value: NO_MEAL_PLAN_VALUE, label: 'No meal plan attached' },
    ...mealPlans.map((plan) => ({
      value: plan.id,
      label: plan.name,
    })),
  ];
}

export function resolveDayExercises(
  day: SplitDay,
  exerciseMap: ReadonlyMap<string, Exercise>,
): ResolvedDayExercise[] {
  return [...day.exercises]
    .sort((a, b) => a.order - b.order)
    .map((assignment) => ({
      assignment,
      exercise: exerciseMap.get(assignment.exerciseId),
    }));
}
