import type { WTrackDatabase } from '../../../../database/index.ts';

export interface FoodLibraryPageProps {
  database?: WTrackDatabase;
  onBack?: () => void;
}

export function formatFoodUsageWarning(usageCount: number): string | undefined {
  if (usageCount <= 0) return undefined;
  const label = usageCount === 1 ? '1 meal' : `${usageCount} meals`;
  return `This food is currently used in ${label}. Deleting it will remove it from those meals, while past logged entries stay intact.`;
}
