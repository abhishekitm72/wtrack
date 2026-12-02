import type { WTrackDatabase } from '../../../../database/index.ts';

export type SplitSubView = 'split' | 'exercises';

export interface SplitHubPageProps {
  database?: WTrackDatabase;
  todayDateKey?: string;
  initialView?: SplitSubView;
  onNavigateToGoals?: () => void;
}
