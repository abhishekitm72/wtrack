import type { WTrackDatabase } from '../../../../database/index.ts';

export type MealsSubView = 'meals' | 'library';

export interface MealsHubPageProps {
  database?: WTrackDatabase;
  initialView?: MealsSubView;
}
