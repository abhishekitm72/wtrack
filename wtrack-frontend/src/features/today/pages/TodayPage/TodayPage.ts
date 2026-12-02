import type { ExerciseSession, WorkoutSet, WTrackDatabase } from '../../../../database/index.ts';
import { computeWorkoutVolumeKg } from '../../services/exerciseHistory.service.ts';

export type TodayMode = 'workout' | 'meals';

export interface TodayPageProps {
  /** Optional normalized local calendar date (`YYYY-MM-DD`); defaults to current local date. */
  dateKey?: string;
  /** Optional Dexie database instance (for isolated testing). */
  database?: WTrackDatabase;
  /** Callback to jump to Split configuration when no split exists yet. */
  onNavigateToSplit?: () => void;
  /** Callback to jump to Meals planning when no meals are planned for today. */
  onNavigateToMeals?: () => void;
}

export interface TodayWorkoutTotals {
  totalExercises: number;
  completedExercises: number;
  totalSets: number;
  totalVolumeKg: number;
  loggedPlannedSets: number;
  extraExercisesCount: number;
}

export function computeTodayWorkoutTotals(
  exerciseSessions: readonly ExerciseSession[],
  setsByExerciseSessionId: Readonly<Record<string, WorkoutSet[]>>,
): TodayWorkoutTotals {
  let completedExercises = 0;
  let totalSets = 0;
  let loggedPlannedSets = 0;
  let extraExercisesCount = 0;

  for (const es of exerciseSessions) {
    if (es.isCompleted) {
      completedExercises += 1;
    }
    if (es.isExtra) {
      extraExercisesCount += 1;
    }
    const setsCount = setsByExerciseSessionId[es.id]?.length ?? 0;
    totalSets += setsCount;
    if (!es.isExtra) {
      loggedPlannedSets += setsCount;
    }
  }

  return {
    totalExercises: exerciseSessions.length,
    completedExercises,
    totalSets,
    totalVolumeKg: computeWorkoutVolumeKg(setsByExerciseSessionId),
    loggedPlannedSets,
    extraExercisesCount,
  };
}
