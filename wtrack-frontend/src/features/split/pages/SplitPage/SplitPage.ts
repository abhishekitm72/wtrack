import { MAX_SPLIT_CYCLE_DAYS, MIN_SPLIT_CYCLE_DAYS } from '../../../../constants/split.constants.ts';
import type { SplitDay, WTrackDatabase } from '../../../../database/index.ts';

export interface SplitPageProps {
  database?: WTrackDatabase;
  todayDateKey?: string;
}

export function canAddSplitDay(currentDayCount: number): boolean {
  return currentDayCount < MAX_SPLIT_CYCLE_DAYS;
}

export function canDeleteSplitDay(currentDayCount: number): boolean {
  return currentDayCount > MIN_SPLIT_CYCLE_DAYS;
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

export function formatShrinkCycleWarning(currentLength: number, nextLength: number): string {
  const removedCount = currentLength - nextLength;
  return `Reducing the cycle from ${currentLength} to ${nextLength} days will permanently remove the last ${removedCount} ${
    removedCount === 1 ? 'day' : 'days'
  } from your split.`;
}
