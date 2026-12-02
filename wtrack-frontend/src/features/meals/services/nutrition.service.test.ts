import { describe, expect, it } from 'vitest';
import type { DailyMealSlot, MealPlan } from '../../../database/types.ts';
import {
  calculateCaloriesFromMacros,
  computeDailyNutritionSummary,
  computeMealPlanSummary,
  scaleFoodMacros,
  validateFoodForm,
  validateNutritionGoals,
} from './nutrition.service.ts';

describe('nutrition.service', () => {
  it('calculates calories from macros using 4/4/9 formula and scales food servings accurately', () => {
    expect(calculateCaloriesFromMacros(30, 40, 10)).toBe(370);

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

  it('computes meal plan totals and daily nutrition summary accurately', () => {
    const plan: MealPlan = {
      id: 'p1',
      name: 'Training Day',
      createdAt: '2026-06-01T00:00:00.000Z',
      updatedAt: '2026-06-01T00:00:00.000Z',
      slots: [
        {
          slotType: 'breakfast',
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
        { slotType: 'lunch', items: [] },
        { slotType: 'pre-workout', items: [] },
        { slotType: 'before-bed', items: [] },
      ],
    };

    expect(computeMealPlanSummary(plan)).toEqual({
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
        slotType: 'breakfast',
        title: 'Breakfast',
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
        slotType: 'lunch',
        title: 'Lunch',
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

  it('validates food forms and nutrition goals', () => {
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

    const badGoals = validateNutritionGoals({
      calories: 20000,
      proteinGrams: -5,
      carbsGrams: 200,
      fatGrams: 60,
    });
    expect(badGoals.calories).toBeDefined();
    expect(badGoals.proteinGrams).toBeDefined();
    expect(badGoals.carbsGrams).toBeUndefined();
  });
});
