import type { MonthlyCalendarData } from '../../services/trends.service.ts';

export interface MonthlyCalendarCardProps {
  calendar: MonthlyCalendarData;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

export function getCalendarSubtitle(doneCount: number, scheduledWorkoutCount: number): string {
  if (scheduledWorkoutCount === 0) {
    return 'No split configured';
  }
  return `${doneCount} of ${scheduledWorkoutCount} workouts completed`;
}
