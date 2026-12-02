import type { TodayWorkoutStatus } from '../../../../database/index.ts';

export interface WorkoutHeroProps {
  workoutName: string;
  splitDayNumber: number | null;
  status: Exclude<TodayWorkoutStatus, 'no-split'>;
  totalExercises: number;
  completedExercises: number;
  totalSets: number;
  totalVolumeKg: number;
  onRestToday: () => void;
  onUndoRest: () => void;
  busy?: boolean;
}

export function computeWorkoutProgressPercent(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((completed / total) * 100));
}

export function isWorkoutFullyCompleted(
  status: Exclude<TodayWorkoutStatus, 'no-split'>,
  completedExercises: number,
  totalExercises: number,
): boolean {
  return status === 'workout' && totalExercises > 0 && completedExercises === totalExercises;
}
