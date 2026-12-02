import type { WTrackDatabase } from '../../../../database/index.ts';

export interface FoodLibraryPageProps {
  database?: WTrackDatabase;
}

export function formatFoodUsageWarning(usageCount: number): string | undefined {
  if (usageCount <= 0) return undefined;
  return `This food is included in ${usageCount} meal ${
    usageCount === 1 ? 'plan' : 'plans'
  }. Deleting it will remove it from those plan templates while preserving past daily logs.`;
}
