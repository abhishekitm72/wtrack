import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppThemeProvider } from '../../../../context/ThemeContext/ThemeContext.tsx';
import {
  addSplitDay,
  createWTrackDatabase,
  getSplitState,
  setCycleStartDate,
  type WTrackDatabase,
} from '../../../../database/index.ts';
import { YouPage } from './YouPage.tsx';

describe('YouPage', () => {
  let testDb: WTrackDatabase;

  beforeEach(() => {
    testDb = createWTrackDatabase(
      `wtrack-you-page-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    );
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('renders This Week empty states without Apple HealthKit placeholders, logs body stats, and renders Monthly trends', async () => {
    await addSplitDay({ name: 'Chest', type: 'workout' }, testDb);
    await addSplitDay({ name: 'Rest', type: 'rest' }, testDb);
    await setCycleStartDate('2026-12-01', testDb);

    render(
      <AppThemeProvider>
        <YouPage todayDateKey="2026-12-01" database={testDb} />
      </AppThemeProvider>,
    );

    // Verify This Week nutrition & body stats empty states
    expect(await screen.findByText('No meals logged in the past 7 days')).toBeInTheDocument();
    expect(screen.getByText('0/7 days')).toBeInTheDocument();
    expect(screen.getByText('No weekly body stats logged yet')).toBeInTheDocument();
    // Ensure native-only Apple Health / Activity Rings are omitted
    expect(screen.queryByText(/apple health/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/activity rings/i)).not.toBeInTheDocument();

    // Switch macro tab inside Nutrition Trends
    fireEvent.click(screen.getByRole('tab', { name: /protein/i }));
    expect(screen.getByRole('heading', { name: 'Daily Protein' })).toBeInTheDocument();

    // Open Log Body Stats modal and log a check-in
    fireEvent.click(screen.getByRole('button', { name: /log stats/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Body Weight'), { target: { value: '74.2' } });
    fireEvent.change(screen.getByLabelText('Body Fat (Optional)'), { target: { value: '15.2' } });
    fireEvent.change(screen.getByLabelText('Waist'), { target: { value: '80.5' } });
    fireEvent.change(screen.getByLabelText('Target Weight (Optional)'), { target: { value: '72.0' } });
    fireEvent.change(screen.getByLabelText('Optional note'), { target: { value: 'Fasted morning' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(await screen.findByText('74.2 kg')).toBeInTheDocument();
    expect(screen.getByText('Fasted morning')).toBeInTheDocument();

    // Switch to Monthly view
    fireEvent.click(screen.getByRole('tab', { name: /monthly/i }));

    expect(await screen.findByRole('heading', { name: 'Cycle Start Date' })).toBeInTheDocument();
    expect(screen.getByText('2-day repeating cycle')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { name: 'December 2026' })).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Body Transformation' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Weight Trend' })).not.toBeInTheDocument();
    expect(screen.getByText('Target 72 kg')).toBeInTheDocument();

    // Switch body transformation metric to Waist (populated) and Neck (empty)
    fireEvent.click(screen.getByRole('tab', { name: 'Waist' }));
    expect(screen.getByText('80.5 cm')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Neck' }));
    expect(screen.getByText('No neck trend yet')).toBeInTheDocument();

    // Update Cycle Start Date and verify persistence
    fireEvent.change(screen.getByLabelText('Cycle Start Date'), {
      target: { value: '2026-12-03' },
    });

    await waitFor(async () => {
      const splitState = await getSplitState(testDb);
      expect(splitState.cycleStartDate).toBe('2026-12-03');
    });
  });
});
