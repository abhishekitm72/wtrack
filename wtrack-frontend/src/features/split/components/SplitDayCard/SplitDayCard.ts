import type { ListCardValue } from '../../../../components/index.ts';
import type { SplitDay } from '../../../../database/index.ts';

export interface SplitDayCardProps {
  day: SplitDay;
  totalDays: number;
  selected: boolean;
  isToday?: boolean;
  /** The day's exercise names in order, one per assignment ("Removed exercise" when missing). */
  exerciseNames: string[];
  onSelect: (dayId: string) => void;
  onMoveUp: (dayIndex: number) => void;
  onMoveDown: (dayIndex: number) => void;
}

export function canMoveDayUp(dayIndex: number): boolean {
  return dayIndex > 0;
}

export function canMoveDayDown(dayIndex: number, totalDays: number): boolean {
  return dayIndex < totalDays - 1;
}

export function formatDayShortCode(dayIndex: number): string {
  return `D${dayIndex + 1}`;
}

/** How many exercise-name chips a card shows before "+N". */
export const MAX_EXERCISE_CHIPS = 2;

/** The exercise count shown at the top right; null for rest days and days without exercises. */
export function formatDayExerciseCount(day: SplitDay): ListCardValue | null {
  const count = day.exercises.length;
  if (day.type === 'rest' || count === 0) {
    return null;
  }
  return { amount: count, unit: count === 1 ? 'exercise' : 'exercises' };
}
