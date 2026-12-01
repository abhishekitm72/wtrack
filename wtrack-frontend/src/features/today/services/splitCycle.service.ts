import type { SplitDay } from '../../../database/types.ts';
import { diffCalendarDays } from '../../../utils/date.ts';

export interface SplitCycleResolutionInput {
  targetDate: string;
  cycleStartDate: string;
  days: readonly SplitDay[];
  restOverrideDates: readonly string[];
}

export interface ResolvedSplitDay {
  cycleDayIndex: number;
  splitDay: SplitDay;
  isScheduledRest: boolean;
  shiftDays: number;
}

/**
 * Deterministically resolves the scheduled SplitDay for `targetDate` using
 * normalized local calendar dates (`YYYY-MM-DD`).
 *
 * Each rest-day override on a date strictly before `targetDate` (and on or after
 * `cycleStartDate`) shifts subsequent scheduled split days forward by one day.
 */
export function resolveScheduledSplitDay({
  targetDate,
  cycleStartDate,
  days,
  restOverrideDates,
}: SplitCycleResolutionInput): ResolvedSplitDay | null {
  if (days.length === 0) {
    return null;
  }

  const orderedDays = [...days].sort((a, b) => a.dayIndex - b.dayIndex);
  const cycleLength = orderedDays.length;
  const elapsedDays = diffCalendarDays(cycleStartDate, targetDate);

  const uniqueOverrides = new Set(restOverrideDates);
  let shiftDays = 0;

  if (elapsedDays >= 0) {
    for (const overrideDate of uniqueOverrides) {
      if (overrideDate >= cycleStartDate && overrideDate < targetDate) {
        shiftDays += 1;
      }
    }
  } else {
    for (const overrideDate of uniqueOverrides) {
      if (overrideDate >= targetDate && overrideDate < cycleStartDate) {
        shiftDays -= 1;
      }
    }
  }

  const effectiveElapsed = elapsedDays - shiftDays;
  const cycleDayIndex = ((effectiveElapsed % cycleLength) + cycleLength) % cycleLength;
  const splitDay = orderedDays[cycleDayIndex];

  return {
    cycleDayIndex,
    splitDay,
    isScheduledRest: splitDay.type === 'rest',
    shiftDays,
  };
}
