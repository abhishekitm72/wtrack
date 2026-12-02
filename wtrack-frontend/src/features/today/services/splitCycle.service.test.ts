import { describe, expect, it } from 'vitest';
import type { SplitDay } from '../../../database/types.ts';
import { diffCalendarDays } from '../../../utils/date.ts';
import { resolveScheduledSplitDay } from './splitCycle.service.ts';

function makeDays(specs: Array<{ name: string; type: 'workout' | 'rest' }>): SplitDay[] {
  return specs.map((spec, index) => ({
    id: `day-${index + 1}`,
    dayIndex: index,
    name: spec.name,
    type: spec.type,
    exercises: [],
    mealPlanId: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
  }));
}

describe('splitCycle.service — resolveScheduledSplitDay', () => {
  const days = makeDays([
    { name: 'Push', type: 'workout' },
    { name: 'Pull', type: 'workout' },
    { name: 'Legs', type: 'workout' },
    { name: 'Rest', type: 'rest' },
  ]);

  it('returns null when no split days are configured', () => {
    expect(
      resolveScheduledSplitDay({
        targetDate: '2026-05-01',
        cycleStartDate: '2026-05-01',
        days: [],
        restOverrideDates: [],
      }),
    ).toBeNull();
  });

  it('resolves exact cycle day and wraps across repeating cycles', () => {
    const start = '2026-05-01';

    expect(
      resolveScheduledSplitDay({ targetDate: '2026-05-01', cycleStartDate: start, days, restOverrideDates: [] })
        ?.splitDay.name,
    ).toBe('Push');
    expect(
      resolveScheduledSplitDay({ targetDate: '2026-05-02', cycleStartDate: start, days, restOverrideDates: [] })
        ?.splitDay.name,
    ).toBe('Pull');
    expect(
      resolveScheduledSplitDay({ targetDate: '2026-05-04', cycleStartDate: start, days, restOverrideDates: [] })
        ?.isScheduledRest,
    ).toBe(true);
    // Wraps back to Day 1 (Push) on day 5
    expect(
      resolveScheduledSplitDay({ targetDate: '2026-05-05', cycleStartDate: start, days, restOverrideDates: [] })
        ?.splitDay.name,
    ).toBe('Push');
    // Wraps cleanly after multiple cycles (day index 10 % 4 = 2 -> Legs)
    expect(
      resolveScheduledSplitDay({ targetDate: '2026-05-11', cycleStartDate: start, days, restOverrideDates: [] })
        ?.splitDay.name,
    ).toBe('Legs');
  });

  it('shifts subsequent split days forward by one day per prior rest override', () => {
    const start = '2026-05-01';
    // Rest override on 2026-05-01 shifts Push from May 1 to May 2
    const may2 = resolveScheduledSplitDay({
      targetDate: '2026-05-02',
      cycleStartDate: start,
      days,
      restOverrideDates: ['2026-05-01'],
    });
    expect(may2?.cycleDayIndex).toBe(0);
    expect(may2?.splitDay.name).toBe('Push');
    expect(may2?.shiftDays).toBe(1);

    // Override on targetDate itself does NOT shift targetDate's underlying scheduled day
    const may1 = resolveScheduledSplitDay({
      targetDate: '2026-05-01',
      cycleStartDate: start,
      days,
      restOverrideDates: ['2026-05-01'],
    });
    expect(may1?.cycleDayIndex).toBe(0);
    expect(may1?.shiftDays).toBe(0);
  });

  it('handles multiple consecutive rest overrides accurately', () => {
    const start = '2026-05-01';
    const overrides = ['2026-05-01', '2026-05-02', '2026-05-03'];

    const may4 = resolveScheduledSplitDay({
      targetDate: '2026-05-04',
      cycleStartDate: start,
      days,
      restOverrideDates: overrides,
    });
    expect(may4?.cycleDayIndex).toBe(0);
    expect(may4?.splitDay.name).toBe('Push');
    expect(may4?.shiftDays).toBe(3);

    const may5 = resolveScheduledSplitDay({
      targetDate: '2026-05-05',
      cycleStartDate: start,
      days,
      restOverrideDates: overrides,
    });
    expect(may5?.cycleDayIndex).toBe(1);
    expect(may5?.splitDay.name).toBe('Pull');
  });

  it('computes calendar day differences deterministically across DST boundaries', () => {
    // Spans spring-forward (Mar 8) and fall-back (Nov 1)
    expect(diffCalendarDays('2026-03-07', '2026-03-09')).toBe(2);
    expect(diffCalendarDays('2026-10-31', '2026-11-02')).toBe(2);

    const resolved = resolveScheduledSplitDay({
      targetDate: '2026-03-09',
      cycleStartDate: '2026-03-07',
      days,
      restOverrideDates: [],
    });
    expect(resolved?.cycleDayIndex).toBe(2);
    expect(resolved?.splitDay.name).toBe('Legs');
  });

  it('handles 1-day and 14-day cycles, dates before start, and deduplicated override dates across wrap boundaries', () => {
    const oneDay = makeDays([{ name: 'Full Body', type: 'workout' }]);
    expect(
      resolveScheduledSplitDay({
        targetDate: '2026-06-15',
        cycleStartDate: '2026-06-01',
        days: oneDay,
        restOverrideDates: ['2026-06-05', '2026-06-05'],
      })?.cycleDayIndex,
    ).toBe(0);

    const fourteenDays = makeDays(
      Array.from({ length: 14 }, (_, idx) => ({
        name: `Day ${idx + 1}`,
        type: idx % 7 === 6 ? ('rest' as const) : ('workout' as const),
      })),
    );
    // Day 14 wraps to Day 1 on elapsed=14, and with 2 prior overrides lands on Day 13 (index 12)
    const wrapped = resolveScheduledSplitDay({
      targetDate: '2026-06-15',
      cycleStartDate: '2026-06-01',
      days: fourteenDays,
      restOverrideDates: ['2026-06-10', '2026-06-02', '2026-06-10'],
    });
    expect(wrapped?.cycleDayIndex).toBe(12);
    expect(wrapped?.shiftDays).toBe(2);

    // Date 1 day before cycleStartDate wraps cleanly to final day of 4-day split
    const beforeStart = resolveScheduledSplitDay({
      targetDate: '2026-04-30',
      cycleStartDate: '2026-05-01',
      days,
      restOverrideDates: [],
    });
    expect(beforeStart?.cycleDayIndex).toBe(3);
    expect(beforeStart?.isScheduledRest).toBe(true);
  });
});
