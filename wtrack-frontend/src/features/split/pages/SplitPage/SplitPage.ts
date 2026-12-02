import { MAX_SPLIT_CYCLE_DAYS, MIN_SPLIT_CYCLE_DAYS } from '../../../../constants/split.constants.ts';
import type { SplitDay, WTrackDatabase } from '../../../../database/index.ts';

export interface SplitPageProps {
  database?: WTrackDatabase;
  todayDateKey?: string;
  onOpenExerciseLibrary?: () => void;
}

export function canAddSplitDay(currentDayCount: number): boolean {
  return currentDayCount < MAX_SPLIT_CYCLE_DAYS;
}

export function canDeleteSplitDay(currentDayCount: number): boolean {
  return currentDayCount > MIN_SPLIT_CYCLE_DAYS;
}

export function validateSplitComposition(workingDays: number, restDays: number): string | null {
  if (!Number.isInteger(workingDays) || workingDays < 1) {
    return 'Select at least 1 working day.';
  }
  if (!Number.isInteger(restDays) || restDays < 0) {
    return 'Rest days cannot be negative.';
  }
  const total = workingDays + restDays;
  if (total < MIN_SPLIT_CYCLE_DAYS || total > MAX_SPLIT_CYCLE_DAYS) {
    return `Total cycle must be between ${MIN_SPLIT_CYCLE_DAYS} and ${MAX_SPLIT_CYCLE_DAYS} days (currently ${total}).`;
  }
  return null;
}

export function formatDeleteDayWarning(day: SplitDay | null): string | undefined {
  if (!day || day.exercises.length === 0) {
    return undefined;
  }
  const count = day.exercises.length;
  return `This day has ${count} assigned ${
    count === 1 ? 'exercise' : 'exercises'
  }. Deleting the day will remove these assignments from the split (exercises remain in your library).`;
}
