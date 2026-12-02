import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppThemeProvider } from '../../../../context/ThemeContext/ThemeContext.tsx';
import {
  createBodyStat,
  createExercise,
  createWTrackDatabase,
  exportWTrackBackup,
  getAllBodyStats,
  type WTrackDatabase,
} from '../../../../database/index.ts';
import { DataBackupCard } from './DataBackupCard.tsx';

describe('DataBackupCard', () => {
  let sourceDb: WTrackDatabase;
  let targetDb: WTrackDatabase;

  beforeEach(() => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sourceDb = createWTrackDatabase(`wtrack-backup-ui-src-${suffix}`);
    targetDb = createWTrackDatabase(`wtrack-backup-ui-dst-${suffix}`);
  });

  afterEach(async () => {
    await sourceDb.delete();
    await targetDb.delete();
  });

  it('shows local counts, rejects invalid files, and confirms before restoring a valid backup', async () => {
    await createExercise({ name: 'Squat', defaultSets: 4 }, sourceDb);
    await createBodyStat({ date: '2026-12-01', bodyWeightKg: 75.0 }, sourceDb);
    const validBackup = await exportWTrackBackup(sourceDb);

    const onDataRestored = vi.fn().mockResolvedValue(undefined);

    render(
      <AppThemeProvider>
        <DataBackupCard
          todayDateKey="2026-12-01"
          database={targetDb}
          onDataRestored={onDataRestored}
        />
      </AppThemeProvider>,
    );

    expect(
      await screen.findByText('0 exercises · 0 workouts · 0 meal days · 0 check-ins'),
    ).toBeInTheDocument();

    const fileInput = screen.getByLabelText('Choose backup JSON file') as HTMLInputElement;

    // Upload invalid JSON -> shows alert, no confirm dialog
    const badFile = {
      name: 'bad.json',
      text: async () => '{"app":"wrong"}',
    } as unknown as File;
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/not a wtrack backup/i);

    // Upload valid backup -> opens confirmation dialog -> restores data
    const goodFile = {
      name: 'wtrack-backup-2026-12-01.json',
      text: async () => JSON.stringify(validBackup),
    } as unknown as File;
    fireEvent.change(fileInput, { target: { files: [goodFile] } });

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(
      screen.getByText(/1 exercises · 0 workouts · 0 meal days · 1 check-ins/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Restore Backup' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(onDataRestored).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('status')).toHaveTextContent(/backup restored/i);
    const stats = await getAllBodyStats(targetDb);
    expect(stats).toHaveLength(1);
    expect(stats[0].bodyWeightKg).toBe(75);
  });
});
