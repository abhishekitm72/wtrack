import type { SplitDay } from '../../../../database/index.ts';

export interface SplitDayCardProps {
  day: SplitDay;
  totalDays: number;
  selected: boolean;
  isToday?: boolean;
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

export function formatDaySubtitle(day: SplitDay): string {
  if (day.type === 'rest') {
    return 'Rest';
  }
  const count = day.exercises.length;
  if (count === 0) {
    return 'No exercises';
  }
  return count === 1 ? '1 exercise' : `${count} exercises`;
}
