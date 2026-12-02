import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_CALORIE_GOAL,
  STANDARD_MEAL_SLOTS,
} from '../../../../constants/nutrition.constants.ts';
import { AppThemeProvider } from '../../../../context/ThemeContext/ThemeContext.tsx';
import {
  createFood,
  createWTrackDatabase,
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

  it('displays default goals, logs food into Breakfast, updates totals, completes slot, and adds an extra meal', async () => {
    await createFood(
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

    render(
      <AppThemeProvider>
        <TodayMealsSection dateKey="2026-06-15" database={testDb} />
      </AppThemeProvider>,
    );

    const slotCount = STANDARD_MEAL_SLOTS.length;
    const expectedPct = Math.round((220 / DEFAULT_CALORIE_GOAL) * 100);

    expect(await screen.findByText(`0 of ${slotCount} done`)).toBeInTheDocument();
    for (const slotDef of STANDARD_MEAL_SLOTS) {
      expect(screen.getByRole('heading', { name: slotDef.title })).toBeInTheDocument();
    }

    // Add Greek Yogurt to Breakfast
    fireEvent.click(screen.getByRole('button', { name: 'Add food to Breakfast' }));
    const foodList = await screen.findByRole('list', { name: /available foods/i });
    fireEvent.click(within(foodList).getByText('Greek Yogurt'));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(await screen.findByText('Greek Yogurt')).toBeInTheDocument();
    expect(screen.getByText(`${expectedPct}%`)).toBeInTheDocument();

    // Complete Breakfast slot
    fireEvent.click(screen.getByRole('button', { name: 'Mark Breakfast complete' }));
    expect(await screen.findByText(`1 of ${slotCount} done`)).toBeInTheDocument();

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
    expect(screen.getByText(`1 of ${slotCount + 1} done`)).toBeInTheDocument();
  });
});
