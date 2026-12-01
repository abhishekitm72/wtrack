import type { WTrackDatabase } from '../../../../database/index.ts';

export interface ExerciseLibraryPageProps {
  database?: WTrackDatabase;
}

export function formatExerciseUsageWarning(usageCount: number): string | undefined {
  if (usageCount <= 0) {
    return undefined;
  }
  return `This exercise is currently assigned to ${usageCount} split ${
    usageCount === 1 ? 'day' : 'days'
  }. Deleting it will also remove it from those split ${usageCount === 1 ? 'day' : 'days'}.`;
}
