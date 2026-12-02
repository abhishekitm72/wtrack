import type { WTrackDatabase } from '../../../../database/index.ts';

export interface TodayMealsSectionProps {
  dateKey: string;
  database?: WTrackDatabase;
  onNavigateToMeals?: () => void;
}
