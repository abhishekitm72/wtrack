import type { Exercise, MealPlan, SplitDay } from '../../../../database/index.ts';

export interface SplitDayCardProps {
  day: SplitDay;
  totalDays: number;
  selected: boolean;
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
