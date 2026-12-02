import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppThemeProvider } from '../../../../context/ThemeContext/ThemeContext.tsx';
import {
  createWTrackDatabase,
  getAppleIntegrationSettings,
  getBodyStatsGoals,
  getNutritionGoals,
  getSplitState,
  getUserProfile,
  type WTrackDatabase,
} from '../../../../database/index.ts';
import { ProfilePage } from './ProfilePage.tsx';

function createTestDb(): WTrackDatabase {
  return createWTrackDatabase(
    `wtrack-profile-page-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );
}

describe('ProfilePage', () => {
  let testDb: WTrackDatabase;

  beforeEach(() => {
    window.localStorage.clear();
    testDb = createTestDb();
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('renders the 6-item Profile menu and saves User Details, Goals, BMI Calculator, Appearance, Apple Watch, and Apple Fitness & Health', async () => {
    render(
      <AppThemeProvider>
        <ProfilePage database={testDb} />
      </AppThemeProvider>,
    );

    const menuNav = await screen.findByRole('navigation', { name: 'Profile menu' });
    expect(screen.queryByRole('heading', { name: /^profile$/i })).not.toBeInTheDocument();
    const buttons = Array.from(menuNav.querySelectorAll('button')).map((b) => b.textContent);
    expect(buttons[0]).toContain('User Details');
    expect(buttons[1]).toContain('Goals');
    expect(buttons[2]).toContain('BMI Calculator');
    expect(buttons[3]).toContain('Appearance');
    expect(buttons[4]).toContain('Apple Watch');
    expect(buttons[5]).toContain('Apple Fitness & Health');

    // 1. User Details
    fireEvent.click(screen.getByRole('button', { name: /user details/i }));
    fireEvent.change(await screen.findByLabelText(/full name/i), {
      target: { value: 'Abhishek Mishra' },
    });
    fireEvent.change(screen.getByLabelText(/^age$/i), { target: { value: '28' } });
    fireEvent.change(screen.getByLabelText(/mobile number/i), {
      target: { value: '+91 98765 43210' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'abhishek@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save details/i }));

    const detailsToast = await screen.findByText('User details saved.');
    expect(detailsToast).toBeInTheDocument();
    expect(detailsToast.closest('.wtrack-toast')).not.toBeNull();

    const storedProfile = await getUserProfile(testDb);
    expect(storedProfile.name).toBe('Abhishek Mishra');
    expect(storedProfile.age).toBe(28);

    // Return to Profile menu and verify hero reflects saved user details
    fireEvent.click(screen.getByRole('button', { name: 'Back to Profile' }));
    expect(await screen.findByRole('heading', { name: 'Abhishek Mishra' })).toBeInTheDocument();
    expect(screen.getByText('abhishek@example.com')).toBeInTheDocument();
    expect(screen.getByText('28 yrs')).toBeInTheDocument();
    expect(screen.getByText('+91 98765 43210')).toBeInTheDocument();

    // 2. Goals — 3 separate cards each with independent Edit / Save
    fireEvent.click(screen.getByRole('button', { name: /^goals/i }));
    expect(await screen.findByText('Total Calories')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /calc from macros/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/macro total:/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/total calories/i)).not.toBeInTheDocument();

    // Card 1: Meal & Nutrition Goals -> Edit -> Save
    fireEvent.click(screen.getByRole('button', { name: 'Edit Meal & Nutrition Goals' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Protein' }), { target: { value: '180' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Carbs' }), { target: { value: '200' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Fats' }), { target: { value: '60' } });
    expect(screen.getByText('2,060')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save Meal & Nutrition Goals' }));
    const mealToast = await screen.findByText('Meal goals saved.');
    expect(mealToast).toBeInTheDocument();
    expect(mealToast.closest('.wtrack-toast')).not.toBeNull();

    // Card 2: Body Stats Goals -> Edit -> Save
    fireEvent.click(screen.getByRole('button', { name: 'Edit Body Stats Goals' }));
    fireEvent.change(screen.getByLabelText(/target weight/i), { target: { value: '72.5' } });
    fireEvent.change(screen.getByLabelText(/target body fat/i), { target: { value: '14' } });
    fireEvent.change(screen.getByLabelText(/target waist/i), { target: { value: '78' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Body Stats Goals' }));
    const bodyToast = await screen.findByText('Body stats goals saved.');
    expect(bodyToast).toBeInTheDocument();
    expect(bodyToast.closest('.wtrack-toast')).not.toBeNull();

    // Card 3: Workout Split Setup (starts in edit mode when unconfigured) -> Save -> switches to read card with Edit
    expect(screen.getByText(/4 working \+ 1 rest = 5-day repeating cycle/i)).toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox', { name: 'Working Days' }), {
      target: { value: '5' },
    });
    expect(screen.getByText(/5 working \+ 1 rest = 6-day repeating cycle/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save Workout Split Setup' }));
    const splitToast = await screen.findByText('Workout split setup saved.');
    expect(splitToast).toBeInTheDocument();
    expect(splitToast.closest('.wtrack-toast')).not.toBeNull();
    expect(
      screen.getByRole('button', { name: 'Edit Workout Split Setup' }),
    ).toBeInTheDocument();

    const storedNutrition = await getNutritionGoals(testDb);
    expect(storedNutrition.calories).toBe(2060);
    expect(storedNutrition.proteinGrams).toBe(180);
    expect(storedNutrition.carbsGrams).toBe(200);
    expect(storedNutrition.fatGrams).toBe(60);
    const storedBodyGoals = await getBodyStatsGoals(testDb);
    expect(storedBodyGoals.targetWeightKg).toBe(72.5);
    expect(storedBodyGoals.targetBodyFatPercent).toBe(14);
    expect(storedBodyGoals.targetWaistCm).toBe(78);
    const storedSplit = await getSplitState(testDb);
    expect(storedSplit.cycleLength).toBe(6);
    expect(storedSplit.days.filter((d) => d.type === 'workout')).toHaveLength(5);
    expect(storedSplit.days.filter((d) => d.type === 'rest')).toHaveLength(1);

    // 3. BMI Calculator
    fireEvent.click(screen.getByRole('button', { name: 'Back to Profile' }));
    fireEvent.click(await screen.findByRole('button', { name: /bmi calculator/i }));
    fireEvent.change(await screen.findByLabelText(/height \(cm\)/i), { target: { value: '175' } });
    fireEvent.change(screen.getByLabelText(/weight \(kg\)/i), { target: { value: '70' } });
    expect(await screen.findByText('22.9')).toBeInTheDocument();
    expect(screen.getByText('56.7 – 76.3 kg')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save Height' }));
    const heightToast = await screen.findByText('Height saved.');
    expect(heightToast.closest('.wtrack-toast')).not.toBeNull();
    const profileWithHeight = await getUserProfile(testDb);
    expect(profileWithHeight.heightCm).toBe(175);

    // 4. Appearance
    fireEvent.click(screen.getByRole('button', { name: 'Back to Profile' }));
    fireEvent.click(await screen.findByRole('button', { name: /appearance/i }));
    fireEvent.click(await screen.findByRole('radio', { name: /^dark\b/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    fireEvent.click(screen.getByRole('radio', { name: /^light\b/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    // 4. Apple Watch
    fireEvent.click(screen.getByRole('button', { name: 'Back to Profile' }));
    fireEvent.click(await screen.findByRole('button', { name: /apple watch/i }));
    fireEvent.change(await screen.findByLabelText(/paired watch name/i), {
      target: { value: 'Apple Watch Ultra 2' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Connect Apple Watch' }));
    expect(await screen.findByText('Apple Watch Ultra 2 connected.')).toBeInTheDocument();

    // 5. Apple Fitness & Health
    fireEvent.click(screen.getByRole('button', { name: 'Back to Profile' }));
    fireEvent.click(await screen.findByRole('button', { name: /apple fitness & health/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Connect Apple Fitness' }));

    await waitFor(async () => {
      const apple = await getAppleIntegrationSettings(testDb);
      expect(apple.appleWatchConnected).toBe(true);
      expect(apple.appleFitnessConnected).toBe(true);
      expect(apple.deviceName).toBe('Apple Watch Ultra 2');
    });
  });
});
