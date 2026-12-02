import type { WTrackDatabase } from '../../../../database/index.ts';

export type YouViewMode = 'week' | 'monthly';

export interface YouPageProps {
  todayDateKey?: string;
  database?: WTrackDatabase;
}
