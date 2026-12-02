import type { Exercise, MealPlan, SplitDay } from '../../../../database/index.ts';

export interface SplitDayCardProps {
  day: SplitDay;
  totalDays: number;
  selected: boolean;
  isToday?: boolean;
  canDelete: boolean;
  exerciseMap: ReadonlyMap<string, Exercise>;
  mealPlan?: MealPlan;
  onSelect: (dayId: string) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onDelete: (day: SplitDay) => void;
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

export function formatExercisePreviewLine(
  exerciseNames: readonly string[],
  isRest: boolean,
): string {
  if (isRest) {
    return 'Recovery & rest';
  }
  if (exerciseNames.length === 0) {
    return 'No exercises assigned yet';
  }
  return exerciseNames.join(' · ');
}
