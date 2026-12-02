import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CALORIE_GOAL } from '../../../../constants/nutrition.constants.ts';
import { AppThemeProvider } from '../../../../context/ThemeContext/ThemeContext.tsx';
import {
  addFoodToMealPlanSlot,
  configureSplitComposition,
  createFood,
  createMealPlanRecord,
  createWTrackDatabase,
  setCycleStartDate,
  setDayMealPlan,
  type WTrackDatabase,
} from '../../../../database/index.ts';
import { TodayMealsSection } from './TodayMealsSection.tsx';

function createTestDb(): WTrackDatabase {
  return createWTrackDatabase(
    `wtrack-today-meals-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );
}

describe('TodayMealsSection', () => {
  let testDb: WTrackDatabase;

  beforeEach(() => {
    testDb = createTestDb();
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('shows empty state with zero standard meal slots when nothing is planned for today, and allows adding an extra meal', async () => {
    await createFood(
      {
        name: 'Whey Shake',
        servingSize: '1 scoop',
        calories: 130,
        proteinGrams: 25,
        carbsGrams: 3,
        fatGrams: 2,
      },
      testDb,
    );

    render(
      <AppThemeProvider>
        <TodayMealsSection dateKey="2026-06-15" database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByText(/no meals planned for today/i)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Breakfast' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Lunch' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /select today meal plan/i })).not.toBeInTheDocument();

    // Add Extra Meal directly from empty state
    fireEvent.click(screen.getByRole('button', { name: /add extra meal/i }));
    fireEvent.change(screen.getByLabelText(/meal name/i), {
      target: { value: 'Midnight Shake' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add meal/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByRole('heading', { name: 'Midnight Shake' })).toBeInTheDocument();
    expect(screen.getByText('0 of 1 done')).toBeInTheDocument();

    // Log food into the extra meal
    fireEvent.click(screen.getByRole('button', { name: 'Add food to Midnight Shake' }));
    const foodList = await screen.findByRole('list', { name: /available foods/i });
    fireEvent.click(within(foodList).getByText('Whey Shake'));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Whey Shake')).toBeInTheDocument();
  });

  it('reflects only planned meal slots from today split day meal plan, completes slot, and adds an extra meal', async () => {
    const yogurt = await createFood(
      {
        name: 'Greek Yogurt',
        servingSize: '200 g',
        calories: 220,
        proteinGrams: 20,
        carbsGrams: 10,
        fatGrams: 11,
      },
      testDb,
    );

    const plan = await createMealPlanRecord('Training Day Plan', testDb);
    await addFoodToMealPlanSlot(plan.id, 'breakfast', yogurt.id, 1, testDb);

    const split = await configureSplitComposition(4, 1, testDb);
    await setCycleStartDate('2026-06-15', testDb);
    await setDayMealPlan(split.days[0].id, plan.id, testDb);

    render(
      <AppThemeProvider>
        <TodayMealsSection dateKey="2026-06-15" database={testDb} />
      </AppThemeProvider>,
    );

    const expectedPct = Math.round((220 / DEFAULT_CALORIE_GOAL) * 100);

    expect(await screen.findByText('Training Day Plan')).toBeInTheDocument();
    expect(screen.getByText('0 of 1 done')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Breakfast' })).toBeInTheDocument();
    expect(screen.getByText('Greek Yogurt')).toBeInTheDocument();
    expect(screen.getByText(`${expectedPct}%`)).toBeInTheDocument();

    // Unplanned slots must NOT be shown on Today
    expect(screen.queryByRole('heading', { name: 'Lunch' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Before Bed' })).not.toBeInTheDocument();

    // Complete Breakfast slot
    fireEvent.click(screen.getByRole('button', { name: 'Mark Breakfast complete' }));
    expect(await screen.findByText('1 of 1 done')).toBeInTheDocument();

    // Add Extra Meal
    fireEvent.click(screen.getByRole('button', { name: /add extra meal/i }));
    fireEvent.change(screen.getByLabelText(/meal name/i), {
      target: { value: 'Midnight Shake' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add meal/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByRole('heading', { name: 'Midnight Shake' })).toBeInTheDocument();
    expect(screen.getByText('1 of 2 done')).toBeInTheDocument();
  });
});
