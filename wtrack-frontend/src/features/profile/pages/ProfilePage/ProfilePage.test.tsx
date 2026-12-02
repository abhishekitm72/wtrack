import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppThemeProvider } from '../../../../context/ThemeContext/ThemeContext.tsx';
import {
  createWTrackDatabase,
  getAppleIntegrationSettings,
  getBodyStatsGoals,
  getNutritionGoals,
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

  it('saves user details, nutrition & body stats goals, Apple Watch/Fitness settings, and theme preference across all 4 tabs', async () => {
    render(
      <AppThemeProvider>
        <ProfilePage database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument();

    // 1. Details tab
    fireEvent.change(await screen.findByLabelText(/full name/i), {
      target: { value: 'Abhishek Mishra' },
    });
    fireEvent.change(screen.getByLabelText(/^age$/i), {
      target: { value: '28' },
    });
    fireEvent.change(screen.getByLabelText(/mobile number/i), {
      target: { value: '+91 98765 43210' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'abhishek@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save details/i }));

    expect(await screen.findByText('Profile details saved.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Abhishek Mishra' })).toBeInTheDocument();
    expect(screen.getByText('28 yrs')).toBeInTheDocument();
    expect(screen.getByText('+91 98765 43210')).toBeInTheDocument();
    expect(screen.getByText('abhishek@example.com')).toBeInTheDocument();

    const storedProfile = await getUserProfile(testDb);
    expect(storedProfile.name).toBe('Abhishek Mishra');
    expect(storedProfile.age).toBe(28);

    // 2. Goals tab (Meals + Body Stats)
    fireEvent.click(screen.getByRole('tab', { name: 'Goals' }));
    expect(await screen.findByText('Meal & Nutrition Goals')).toBeInTheDocument();
    expect(screen.getByText('Body Stats Goals')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /calc from macros/i }));
    fireEvent.click(screen.getByRole('button', { name: /save meal goals/i }));
    expect(await screen.findByText('Daily meal goals saved.')).toBeInTheDocument();

    const storedNutrition = await getNutritionGoals(testDb);
    expect(storedNutrition.calories).toBe(
      storedNutrition.proteinGrams * 4 +
        storedNutrition.carbsGrams * 4 +
        storedNutrition.fatGrams * 9,
    );

    fireEvent.change(screen.getByLabelText(/target weight/i), { target: { value: '72.5' } });
    fireEvent.change(screen.getByLabelText(/target body fat/i), { target: { value: '14' } });
    fireEvent.change(screen.getByLabelText(/target waist/i), { target: { value: '78' } });
    fireEvent.click(screen.getByRole('button', { name: /save body goals/i }));
    expect(await screen.findByText('Body stats goals saved.')).toBeInTheDocument();

    const storedBodyGoals = await getBodyStatsGoals(testDb);
    expect(storedBodyGoals.targetWeightKg).toBe(72.5);
    expect(storedBodyGoals.targetBodyFatPercent).toBe(14);
    expect(storedBodyGoals.targetWaistCm).toBe(78);

    // 3. Apple tab (Watch & Fitness)
    fireEvent.click(screen.getByRole('tab', { name: 'Apple' }));
    expect(await screen.findByRole('heading', { name: 'Apple Watch' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /apple fitness/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/paired watch name/i), {
      target: { value: 'Apple Watch Ultra 2' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Connect Apple Watch' }));
    expect(await screen.findByText('Apple Watch Ultra 2 connected.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Connect Apple Fitness' }));
    await waitFor(async () => {
      const apple = await getAppleIntegrationSettings(testDb);
      expect(apple.appleWatchConnected).toBe(true);
      expect(apple.appleFitnessConnected).toBe(true);
      expect(apple.deviceName).toBe('Apple Watch Ultra 2');
    });

    // 4. Appearance tab (Theme)
    fireEvent.click(screen.getByRole('tab', { name: 'Appearance' }));
    fireEvent.click(screen.getByRole('radio', { name: /^dark\b/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    fireEvent.click(screen.getByRole('radio', { name: /^light\b/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});
