import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MIN_SPLIT_CYCLE_DAYS } from '../../../../constants/split.constants.ts';
import { AppThemeProvider } from '../../../../context/ThemeContext/ThemeContext.tsx';
import {
  addSetToExerciseSession,
  assignExercisesToDay,
  createExercise,
  createWTrackDatabase,
  resolveAndSyncTodaySession,
  setCycleLength,
  setCycleStartDate,
  updateSplitDay,
  updateWorkoutSet,
  type WTrackDatabase,
} from '../../../../database/index.ts';
import { TodayPage } from './TodayPage.tsx';

function createTestDb(): WTrackDatabase {
  return createWTrackDatabase(
    `wtrack-today-page-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );
}

describe('TodayPage', () => {
  let testDb: WTrackDatabase;

  beforeEach(() => {
    testDb = createTestDb();
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('shows empty state when no split is configured and supports Workout/Meals toggle', async () => {
    render(
      <AppThemeProvider>
        <TodayPage dateKey="2026-06-10" database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByText(/no workout split configured yet/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Meals' }));
    expect(await screen.findByRole('heading', { name: 'Breakfast' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Workout' }));
    expect(screen.getByText(/no workout split configured yet/i)).toBeInTheDocument();
  });

  it('displays scheduled workout, auto-expands first exercise, logs default sets, shows PR/delta & history, and completes exercise', async () => {
    const bench = await createExercise(
      { name: 'Barbell Bench Press', notes: 'Pause on chest', defaultSets: 3 },
      testDb,
    );
    const extra = await createExercise({ name: 'Lateral Raise', defaultSets: 3 }, testDb);

    const split = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
    await setCycleStartDate('2026-06-05', testDb);
    await updateSplitDay(split.days[0].id, { name: 'Push Day' }, testDb);
    await assignExercisesToDay(split.days[0].id, [bench.id], testDb);
    await updateSplitDay(split.days[1].id, { name: 'Recovery', type: 'rest' }, testDb);

    // Seed a historical session on 2026-06-05 (Day 1) with 80 kg x 8
    const prevSnap = await resolveAndSyncTodaySession('2026-06-05', testDb);
    const prevSet = await addSetToExerciseSession(prevSnap.exerciseSessions[0].id, testDb);
    await updateWorkoutSet(prevSet.id, { weightKg: 80, reps: 8 }, testDb);

    // Load Today on 2026-06-10 (wraps back to Push Day after 5-day cycle!)
    render(
      <AppThemeProvider>
        <TodayPage dateKey="2026-06-10" database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByRole('heading', { name: 'Push Day' })).toBeInTheDocument();
    // First exercise auto-expanded -> notes, PREVIOUS history, and VOLUME metric visible
    expect(screen.getByText('Pause on chest')).toBeInTheDocument();
    expect(screen.getByText('PREVIOUS')).toBeInTheDocument();
    expect(screen.getByText('0 kg')).toBeInTheDocument();

    // Tap Log 3 Sets
    fireEvent.click(screen.getByRole('button', { name: 'Log 3 Sets' }));
    const weightInput1 = await screen.findByLabelText('Set 1 weight in kg');
    expect(weightInput1).toHaveValue('80');

    // Increase Set 1 weight to 85 kg -> triggers PR badge and +5 kg delta!
    fireEvent.change(weightInput1, { target: { value: '85' } });
    fireEvent.blur(weightInput1);

    expect(await screen.findByText('+5 kg')).toBeInTheDocument();
    expect(screen.getAllByText('PR').length).toBeGreaterThanOrEqual(1);

    // Mark exercise complete -> Workout Complete badge appears
    fireEvent.click(screen.getByRole('button', { name: /mark barbell bench press complete/i }));
    expect(await screen.findByText('Workout Complete')).toBeInTheDocument();

    // Add Extra Exercise via dialog
    fireEvent.click(screen.getByRole('button', { name: /add extra exercise/i }));
    const pickerList = await screen.findByRole('list', { name: /available exercises/i });
    fireEvent.click(within(pickerList).getByText(extra.name));
    fireEvent.click(screen.getByRole('button', { name: /add 1 exercise/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByRole('heading', { name: 'Lateral Raise' })).toBeInTheDocument();

    // Rest Today with logged planned sets -> opens confirmation dialog
    fireEvent.click(screen.getByRole('button', { name: /rest today/i }));
    expect(await screen.findByText(/mark today as rest day/i)).toBeInTheDocument();

    const confirmDialog = screen.getByRole('dialog');
    fireEvent.click(within(confirmDialog).getByRole('button', { name: /rest today/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Planned Bench cleared, Extra Lateral Raise preserved, Undo Rest button shown
    expect(await screen.findByRole('button', { name: /undo rest/i })).toBeInTheDocument();
    expect(screen.getByText(/push day moved to tomorrow/i)).toBeInTheDocument();
    expect(screen.queryByText(/barbell bench press/i)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Lateral Raise' })).toBeInTheDocument();

    // Undo Rest -> restores Bench Press alongside Extra Lateral Raise
    fireEvent.click(screen.getByRole('button', { name: /undo rest/i }));
    expect(await screen.findByRole('heading', { name: 'Barbell Bench Press' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Lateral Raise' })).toBeInTheDocument();
  });

  it('displays scheduled rest day cleanly', async () => {
    const split = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
    await setCycleStartDate('2026-06-10', testDb);
    await updateSplitDay(split.days[0].id, { name: 'Rest & Recovery', type: 'rest' }, testDb);

    render(
      <AppThemeProvider>
        <TodayPage dateKey="2026-06-10" database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByText('Scheduled Rest Day')).toBeInTheDocument();
    expect(screen.getByText('Rest Day')).toBeInTheDocument();
  });
});
