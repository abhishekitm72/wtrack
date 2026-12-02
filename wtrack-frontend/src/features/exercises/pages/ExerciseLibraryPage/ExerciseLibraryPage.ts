import type { WTrackDatabase } from '../../../../database/index.ts';

export interface ExerciseLibraryPageProps {
  database?: WTrackDatabase;
  onBack?: () => void;
}

export function formatExerciseUsageWarning(usageCount: number): string | undefined {
  if (usageCount <= 0) {
    return undefined;
  }
  const dayLabel = usageCount === 1 ? '1 split day' : `${usageCount} split days`;
  return `This exercise is currently assigned to ${dayLabel}. Deleting it will remove it from those days.`;
}
