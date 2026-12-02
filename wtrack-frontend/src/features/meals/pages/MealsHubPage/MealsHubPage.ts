import type { WTrackDatabase } from '../../../../database/index.ts';

export type MealsSubView = 'plans' | 'library';

export interface MealsHubPageProps {
  database?: WTrackDatabase;
  initialView?: MealsSubView;
}
