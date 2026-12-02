import { describe, expect, it } from 'vitest';
import {
  createDefaultNutritionGoals,
  type BodyStatCheckIn,
  type DailyMealLogWithSlots,
  type SplitState,
  type WorkoutSessionMetrics,
} from '../../../database/index.ts';
import {
  buildBodyTrendSeries,
  buildMonthlyBodyStatsSummary,
  buildMonthlyCalendarData,
  buildMonthlyNutritionSummary,
  buildWeeklyNutritionSeries,
  validateBodyStatForm,
} from './trends.service.ts';

describe('trends.service', () => {
  describe('buildWeeklyNutritionSeries', () => {
    it('returns 7 days with 0 logged days when no meal logs exist', () => {
      const goals = createDefaultNutritionGoals();
      const series = buildWeeklyNutritionSeries('2026-12-01', [], goals, 'calories');

      expect(series.days).toHaveLength(7);
      expect(series.days[0].date).toBe('2026-11-25');
      expect(series.days[6].date).toBe('2026-12-01');
      expect(series.loggedDaysCount).toBe(0);
      expect(series.averageValue).toBe(0);
      expect(series.goalValue).toBe(goals.calories);
    });

    it('aggregates logged days and computes macro averages accurately', () => {
      const goals = createDefaultNutritionGoals();
      const now = '2026-12-01T08:00:00.000Z';
      const logs: DailyMealLogWithSlots[] = [
        {
          log: {
            id: 'log-1',
            date: '2026-11-30',
            mealPlanId: null,
            isManualPlanOverride: false,
            createdAt: now,
            updatedAt: now,
          },
          slots: [
            {
              id: 'slot-1',
              dailyMealLogId: 'log-1',
              planSlotId: null,
              title: 'Breakfast',
              time: '08:00',
              orderIndex: 0,
              isExtra: false,
              isCompleted: true,
              items: [
                {
                  id: 'item-1',
                  foodId: 'f-1',
                  foodName: 'Oats',
                  servingSize: '100g',
                  servings: 1,
                  calories: 1800,
                  proteinGrams: 140,
                  carbsGrams: 180,
                  fatGrams: 50,
                  fromPlan: false,
                },
              ],
              createdAt: now,
              updatedAt: now,
            },
          ],
        },
        {
          log: {
            id: 'log-2',
            date: '2026-12-01',
            mealPlanId: null,
            isManualPlanOverride: false,
            createdAt: now,
            updatedAt: now,
          },
          slots: [
            {
              id: 'slot-2',
              dailyMealLogId: 'log-2',
              planSlotId: null,
              title: 'Lunch',
              time: '13:00',
              orderIndex: 1,
              isExtra: false,
              isCompleted: true,
              items: [
                {
                  id: 'item-2',
                  foodId: 'f-2',
                  foodName: 'Chicken Bowl',
                  servingSize: '1 bowl',
                  servings: 1,
                  calories: 2200,
                  proteinGrams: 180,
                  carbsGrams: 220,
                  fatGrams: 60,
                  fromPlan: false,
                },
              ],
              createdAt: now,
              updatedAt: now,
            },
          ],
        },
      ];

      const calSeries = buildWeeklyNutritionSeries('2026-12-01', logs, goals, 'calories');
      expect(calSeries.loggedDaysCount).toBe(2);
      expect(calSeries.averageValue).toBe(2000);

      const proteinSeries = buildWeeklyNutritionSeries('2026-12-01', logs, goals, 'proteinGrams');
      expect(proteinSeries.averageValue).toBe(160);
      expect(proteinSeries.goalValue).toBe(160);

      const monthlyNut = buildMonthlyNutritionSummary([logs[1]]);
      expect(monthlyNut.loggedDaysCount).toBe(1);
      expect(monthlyNut.avgCalories).toBe(2200);
      expect(monthlyNut.avgProteinGrams).toBe(180);
    });
  });

  describe('buildMonthlyCalendarData', () => {
    const splitState: SplitState = {
      cycleLength: 5,
      cycleStartDate: '2026-12-01',
      days: [
        { id: 'd1', dayIndex: 0, name: 'Chest', type: 'workout', exercises: [], mealPlanId: null, updatedAt: '' },
        { id: 'd2', dayIndex: 1, name: 'Back', type: 'workout', exercises: [], mealPlanId: null, updatedAt: '' },
        { id: 'd3', dayIndex: 2, name: 'Arms', type: 'workout', exercises: [], mealPlanId: null, updatedAt: '' },
        { id: 'd4', dayIndex: 3, name: 'Legs', type: 'workout', exercises: [], mealPlanId: null, updatedAt: '' },
        { id: 'd5', dayIndex: 4, name: 'Active Rest', type: 'rest', exercises: [], mealPlanId: null, updatedAt: '' },
      ],
    };

    it('matches December 2026 5-day repeating cycle counts (25 planned, 6 rest) and marks done & override days', () => {
      const calendarNoSessions = buildMonthlyCalendarData({
        year: 2026,
        month: 12,
        todayDateKey: '2026-12-01',
        splitState,
        monthSessions: [],
        allRestOverrideDates: [],
      });

      expect(calendarNoSessions.cells).toHaveLength(31);
      expect(calendarNoSessions.leadingEmptyCells).toBe(2); // Dec 1, 2026 is Tuesday (index 2)
      expect(calendarNoSessions.plannedCount).toBe(25);
      expect(calendarNoSessions.restCount).toBe(6);
      expect(calendarNoSessions.doneCount).toBe(0);
      expect(calendarNoSessions.cells[0].isToday).toBe(true);
      expect(calendarNoSessions.cells[4].status).toBe('rest'); // Dec 5 = Day 5 Rest

      // Now add 1 done workout on Dec 1 and 1 unplanned rest override on Dec 2 (shifts Dec 5 rest to Dec 6!)
      const monthSessions: WorkoutSessionMetrics[] = [
        {
          session: {
            id: 'ws-1',
            date: '2026-12-01',
            workoutName: 'Chest',
            weekdayIndex: 2,
            splitDayId: 'd1',
            cycleDayIndex: 0,
            isManualRoutineOverride: false,
            isRestOverride: false,
            createdAt: '',
            updatedAt: '',
          },
          totalExercises: 4,
          completedExercises: 4,
          totalSets: 12,
          totalVolumeKg: 4800,
          hasWorkoutActivity: true,
        },
        {
          session: {
            id: 'ws-2',
            date: '2026-12-02',
            workoutName: 'Back',
            weekdayIndex: 3,
            splitDayId: 'd2',
            cycleDayIndex: 1,
            isManualRoutineOverride: false,
            isRestOverride: true,
            createdAt: '',
            updatedAt: '',
          },
          totalExercises: 0,
          completedExercises: 0,
          totalSets: 0,
          totalVolumeKg: 0,
          hasWorkoutActivity: false,
        },
      ];

      const calendarWithActivity = buildMonthlyCalendarData({
        year: 2026,
        month: 12,
        todayDateKey: '2026-12-02',
        splitState,
        monthSessions,
        allRestOverrideDates: ['2026-12-02'],
      });

      expect(calendarWithActivity.doneCount).toBe(1);
      expect(calendarWithActivity.cells[0].status).toBe('done');
      expect(calendarWithActivity.cells[1].status).toBe('rest'); // Rest override
      expect(calendarWithActivity.cells[4].status).toBe('planned'); // Dec 5 shifted to Legs
      expect(calendarWithActivity.cells[5].status).toBe('rest'); // Dec 6 is now scheduled rest
      expect(calendarWithActivity.totalSets).toBe(12);
      expect(calendarWithActivity.totalVolumeKg).toBe(4800);
    });
  });

  describe('buildBodyTrendSeries & buildMonthlyBodyStatsSummary', () => {
    const checkIns: BodyStatCheckIn[] = [
      {
        id: 'bs-1',
        date: '2026-08-01',
        bodyWeightKg: 78.0,
        bodyFatPercent: 18.0,
        neckCm: null,
        chestCm: null,
        bellyCm: null,
        waistCm: 86.0,
        hipCm: null,
        leftArmCm: null,
        rightArmCm: null,
        leftThighCm: null,
        rightThighCm: null,
        targetWeightKg: 72.0,
        note: '',
        createdAt: '2026-08-01T07:00:00.000Z',
        updatedAt: '2026-08-01T07:00:00.000Z',
      },
      {
        id: 'bs-2',
        date: '2026-11-15',
        bodyWeightKg: 75.5,
        bodyFatPercent: 16.0,
        neckCm: null,
        chestCm: null,
        bellyCm: null,
        waistCm: 82.0,
        hipCm: null,
        leftArmCm: null,
        rightArmCm: null,
        leftThighCm: null,
        rightThighCm: null,
        targetWeightKg: 72.0,
        note: '',
        createdAt: '2026-11-15T07:00:00.000Z',
        updatedAt: '2026-11-15T07:00:00.000Z',
      },
      {
        id: 'bs-3',
        date: '2026-12-01',
        bodyWeightKg: 74.2,
        bodyFatPercent: null,
        neckCm: 38.5,
        chestCm: 101.5,
        bellyCm: 84.0,
        waistCm: 80.5,
        hipCm: 96.0,
        leftArmCm: 36.4,
        rightArmCm: 36.7,
        leftThighCm: 57.8,
        rightThighCm: 58.0,
        targetWeightKg: 72.0,
        note: 'Fasted morning',
        createdAt: '2026-12-01T07:00:00.000Z',
        updatedAt: '2026-12-01T07:00:00.000Z',
      },
    ];

    it('filters by timeframe (1M, 3M, All) and skips null measurements', () => {
      const series1M = buildBodyTrendSeries(checkIns, 'bodyWeightKg', '1M', '2026-12-01');
      expect(series1M.points.map((p) => p.id)).toEqual(['bs-2', 'bs-3']);
      expect(series1M.latestValue).toBe(74.2);
      expect(series1M.deltaValue).toBe(-1.3);
      expect(series1M.targetWeightKg).toBe(72.0);

      const seriesAll = buildBodyTrendSeries(checkIns, 'bodyWeightKg', 'All', '2026-12-01');
      expect(seriesAll.points).toHaveLength(3);
      expect(seriesAll.deltaValue).toBe(-3.8);

      const bodyFatAll = buildBodyTrendSeries(checkIns, 'bodyFatPercent', 'All', '2026-12-01');
      expect(bodyFatAll.points.map((p) => p.id)).toEqual(['bs-1', 'bs-2']);
      expect(bodyFatAll.targetWeightKg).toBeNull();

      const monthSummary = buildMonthlyBodyStatsSummary(checkIns, 2026, 12);
      expect(monthSummary.checkInCount).toBe(1);
      expect(monthSummary.latestWeightKg).toBe(74.2);
      expect(monthSummary.weightDeltaKg).toBeNull();
    });
  });

  describe('validateBodyStatForm', () => {
    it('validates required body weight and optional circumference fields', () => {
      const invalid = validateBodyStatForm({
        date: '2026-12-01',
        bodyWeightKg: '',
        bodyFatPercent: '99',
        neckCm: '',
        chestCm: '',
        bellyCm: '',
        waistCm: '',
        hipCm: '',
        leftArmCm: '',
        rightArmCm: '',
        leftThighCm: '',
        rightThighCm: '',
        targetWeightKg: '',
        note: '',
      });
      expect(invalid.isValid).toBe(false);
      expect(invalid.errors.bodyWeightKg).toBeTruthy();
      expect(invalid.errors.bodyFatPercent).toBeTruthy();

      const valid = validateBodyStatForm({
        date: '2026-12-01',
        bodyWeightKg: '74.25',
        bodyFatPercent: '15.2',
        neckCm: '38.5',
        chestCm: '',
        bellyCm: '',
        waistCm: '80.5',
        hipCm: '',
        leftArmCm: '',
        rightArmCm: '',
        leftThighCm: '',
        rightThighCm: '',
        targetWeightKg: '72.0',
        note: '  Fasted morning  ',
      });
      expect(valid.isValid).toBe(true);
      expect(valid.payload?.bodyWeightKg).toBe(74.3);
      expect(valid.payload?.waistCm).toBe(80.5);
      expect(valid.payload?.chestCm).toBeNull();
      expect(valid.payload?.note).toBe('Fasted morning');
    });
  });
});
