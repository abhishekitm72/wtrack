import Dexie, { type EntityTable } from 'dexie';
import { WTRACK_DB_NAME } from '../constants/split.constants.ts';
import type { Exercise, MealPlan, SplitConfig, SplitDay } from './types.ts';

export class WTrackDatabase extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  splitDays!: EntityTable<SplitDay, 'id'>;
  splitConfig!: EntityTable<SplitConfig, 'id'>;
  mealPlans!: EntityTable<MealPlan, 'id'>;

  constructor(name: string = WTRACK_DB_NAME) {
    super(name);
    this.version(1).stores({
      exercises: 'id, name, createdAt, updatedAt',
      splitDays: 'id, dayIndex, type, mealPlanId',
      splitConfig: 'id',
      mealPlans: 'id, name',
    });
  }
}

export function createWTrackDatabase(name: string = WTRACK_DB_NAME): WTrackDatabase {
  return new WTrackDatabase(name);
}

export const db = createWTrackDatabase();
