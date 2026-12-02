import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppThemeProvider } from '../../../../context/ThemeContext/ThemeContext.tsx';
import {
  addSplitDay,
  assignExercisesToDay,
  createExercise,
  createWTrackDatabase,
  getSplitState,
  type WTrackDatabase,
} from '../../../../database/index.ts';
import { ExerciseLibraryPage } from './ExerciseLibraryPage.tsx';

function createTestDb(): WTrackDatabase {
  return createWTrackDatabase(
    `wtrack-ex-page-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );
}

describe('ExerciseLibraryPage', () => {
  let testDb: WTrackDatabase;

  beforeEach(() => {
    testDb = createTestDb();
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('shows empty state initially, validates inputs, and creates an exercise', async () => {
    render(
      <AppThemeProvider>
        <ExerciseLibraryPage database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByText(/no exercises yet/i)).toBeInTheDocument();

    const newButtons = screen.getAllByRole('button', { name: /new exercise/i });
    fireEvent.click(newButtons[0]);

    // Trigger validation error on empty name
    fireEvent.click(screen.getByRole('button', { name: /create exercise/i }));
    expect(await screen.findByText(/exercise name is required/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/exercise name/i), {
      target: { value: 'Romanian Deadlift' },
    });
    fireEvent.click(screen.getByRole('button', { name: /increase default sets/i }));
    fireEvent.change(screen.getByLabelText(/rep range/i), {
      target: { value: '8-12' },
    });
    fireEvent.change(screen.getByLabelText(/notes/i), {
      target: { value: 'Slow eccentric, hinge at hips' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create exercise/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(await screen.findByText('Romanian Deadlift')).toBeInTheDocument();
    expect(screen.getByText('4 sets · 8-12 reps · Slow eccentric, hinge at hips')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Exercise Library' })).not.toBeInTheDocument();
  });

  it('edits an exercise and supports searching with no-results empty state', async () => {
    await createExercise({ name: 'Bench Press', defaultSets: 3, notes: 'Flat' }, testDb);
    await createExercise({ name: 'Lat Pulldown', defaultSets: 4, notes: 'Wide grip' }, testDb);

    render(
      <AppThemeProvider>
        <ExerciseLibraryPage database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByText('Bench Press')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit Bench Press' }));
    fireEvent.change(screen.getByLabelText(/exercise name/i), {
      target: { value: 'Dumbbell Bench Press' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(await screen.findByText('Dumbbell Bench Press')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/search exercises/i), {
      target: { value: 'nonexistent' },
    });
    expect(screen.getByText(/no matching exercises/i)).toBeInTheDocument();

    const clearButtons = screen.getAllByRole('button', { name: /clear search/i });
    fireEvent.click(clearButtons[0]);
    expect(screen.getByText('Lat Pulldown')).toBeInTheDocument();
  });

  it('warns when deleting an exercise referenced in a split day and cleans up references', async () => {
    const squat = await createExercise({ name: 'Back Squat', defaultSets: 5 }, testDb);
    const day = await addSplitDay({ name: 'Legs', type: 'workout' }, testDb);
    await assignExercisesToDay(day.id, [squat.id], testDb);

    render(
      <AppThemeProvider>
        <ExerciseLibraryPage database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByText('Back Squat')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Back Squat' }));

    expect(await screen.findByText(/currently assigned to 1 split day/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }));

    await waitFor(() => {
      expect(screen.queryByText('Back Squat')).not.toBeInTheDocument();
    });

    const splitState = await getSplitState(testDb);
    expect(splitState.days[0].exercises).toHaveLength(0);
  });
});
