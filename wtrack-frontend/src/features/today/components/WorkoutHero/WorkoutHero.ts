import type { AppBadgeTone } from '../../../../components/index.ts';
import type { TodayWorkoutStatus } from '../../../../database/index.ts';

export interface WorkoutHeroProps {
  workoutName: string;
  splitDayNumber: number | null;
  status: Exclude<TodayWorkoutStatus, 'no-split'>;
  totalExercises: number;
  completedExercises: number;
  totalSets: number;
  onRestToday: () => void;
  onUndoRest: () => void;
  busy?: boolean;
}

export interface HeroStatusMeta {
  label: string;
  tone: AppBadgeTone;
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

export function getHeroStatusMeta(
  status: Exclude<TodayWorkoutStatus, 'no-split'>,
  completedExercises: number,
  totalExercises: number,
): HeroStatusMeta {
  if (status === 'rest-override') {
    return { label: 'Rest Override', tone: 'warning' };
  }
  if (status === 'scheduled-rest') {
    return { label: 'Rest Day', tone: 'secondary' };
  }
  if (isWorkoutFullyCompleted(status, completedExercises, totalExercises)) {
    return { label: 'Workout Complete', tone: 'success' };
  }
  return { label: 'Workout Day', tone: 'primary' };
}
