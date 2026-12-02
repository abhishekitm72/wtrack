import type { WTrackDataSummary, WTrackDatabase } from '../../../../database/index.ts';

export interface DataBackupCardProps {
  todayDateKey: string;
  database?: WTrackDatabase;
  onDataRestored: () => Promise<void>;
}

export function buildBackupFilename(dateKey: string): string {
  return `wtrack-backup-${dateKey}.json`;
}

export function formatSummaryLine(summary: WTrackDataSummary): string {
  return `${summary.exercises} exercises · ${summary.workoutSessions} workouts · ${summary.dailyMealLogs} meal days · ${summary.bodyStats} check-ins`;
}
