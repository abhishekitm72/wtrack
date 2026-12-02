import { describe, expect, it } from 'vitest';
import type { DailyMealSlot, MealTemplate } from '../../../database/types.ts';
import {
  calculateCaloriesFromMacros,
  computeDailyNutritionSummary,
  computeMealsSummary,
  formatMealTime,
  scaleFoodMacros,
  validateFoodForm,
} from './nutrition.service.ts';

describe('nutrition.service', () => {
  it('calculates calories from macros using 4/4/9 formula, formats meal times, and scales servings accurately', () => {
    expect(calculateCaloriesFromMacros(30, 40, 10)).toBe(370);
    expect(formatMealTime('08:00')).toBe('8:00 AM');
    expect(formatMealTime('13:30')).toBe('1:30 PM');
    expect(formatMealTime('00:15')).toBe('12:15 AM');
    expect(formatMealTime('')).toBe('');

    const scaled = scaleFoodMacros(
      { calories: 165, proteinGrams: 31, carbsGrams: 0, fatGrams: 3.6 },
      1.5,
    );
    expect(scaled).toEqual({
      calories: 248,
      proteinGrams: 46.5,
      carbsGrams: 0,
      fatGrams: 5.4,
    });
  });

  it('computes daily meals totals and daily nutrition summary accurately', () => {
    const meals: MealTemplate[] = [
      {
        id: 'ms1',
        title: 'Breakfast',
        time: '08:00',
        order: 0,
        createdAt: '2026-06-01T00:00:00.000Z',
        updatedAt: '2026-06-01T00:00:00.000Z',
        items: [
          {
            id: 'i1',
            foodId: 'f1',
            foodName: 'Oats',
            servingSize: '100 g',
            servings: 1,
            caloriesPerServing: 380,
            proteinPerServing: 13,
            carbsPerServing: 67,
            fatPerServing: 7,
            order: 0,
          },
        ],
      },
      {
        id: 'ms2',
        title: 'Lunch',
        time: '13:00',
        order: 1,
        createdAt: '2026-06-01T00:00:00.000Z',
        updatedAt: '2026-06-01T00:00:00.000Z',
        items: [],
      },
    ];

    expect(computeMealsSummary(meals)).toEqual({
      foodCount: 1,
      calories: 380,
      proteinGrams: 13,
      carbsGrams: 67,
      fatGrams: 7,
    });

    const slots: DailyMealSlot[] = [
      {
        id: 's1',
        dailyMealLogId: 'l1',
        planSlotId: 'ms1',
        title: 'Breakfast',
        time: '08:00',
        orderIndex: 0,
        isExtra: false,
        isCompleted: true,
        items: [
          {
            id: 'li1',
            foodId: 'f1',
            foodName: 'Oats',
            servingSize: '100 g',
            servings: 1,
            calories: 550,
            proteinGrams: 40,
            carbsGrams: 55,
            fatGrams: 13,
            fromPlan: false,
          },
        ],
        createdAt: '2026-06-01T00:00:00.000Z',
        updatedAt: '2026-06-01T00:00:00.000Z',
      },
      {
        id: 's2',
        dailyMealLogId: 'l1',
        planSlotId: 'ms2',
        title: 'Lunch',
        time: '13:00',
        orderIndex: 1,
        isExtra: false,
        isCompleted: false,
        items: [],
        createdAt: '2026-06-01T00:00:00.000Z',
        updatedAt: '2026-06-01T00:00:00.000Z',
      },
    ];

    const summary = computeDailyNutritionSummary(slots, {
      calories: 2200,
      proteinGrams: 160,
      carbsGrams: 220,
      fatGrams: 65,
    });
    expect(summary.totals.calories).toBe(550);
    expect(summary.remainingCalories).toBe(1650);
    expect(summary.caloriePercent).toBe(25);
    expect(summary.proteinPercent).toBe(25);
    expect(summary.carbsPercent).toBe(25);
    expect(summary.fatPercent).toBe(20);
    expect(summary.completedSlots).toBe(1);
    expect(summary.totalSlots).toBe(2);
  });

  it('validates food forms accurately', () => {
    const badFood = validateFoodForm({
      name: '  ',
      servingSize: '',
      calories: -10,
      proteinGrams: 600,
      carbsGrams: 0,
      fatGrams: 0,
    });
    expect(badFood.name).toBeDefined();
    expect(badFood.servingSize).toBeDefined();
    expect(badFood.calories).toBeDefined();
    expect(badFood.proteinGrams).toBeDefined();
  });
});
