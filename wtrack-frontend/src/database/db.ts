import Dexie, { type EntityTable } from 'dexie';
import { WTRACK_DB_NAME } from '../constants/split.constants.ts';
import { toLocalDateKey } from '../utils/date.ts';
import type {
  Exercise,
  ExerciseSession,
  MealPlan,
  SplitConfig,
  SplitDay,
  WorkoutSession,
  WorkoutSet,
} from './types.ts';

export class WTrackDatabase extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  splitDays!: EntityTable<SplitDay, 'id'>;
  splitConfig!: EntityTable<SplitConfig, 'id'>;
  mealPlans!: EntityTable<MealPlan, 'id'>;
  workoutSessions!: EntityTable<WorkoutSession, 'id'>;
  exerciseSessions!: EntityTable<ExerciseSession, 'id'>;
  workoutSets!: EntityTable<WorkoutSet, 'id'>;

  constructor(name: string = WTRACK_DB_NAME) {
    super(name);

    this.version(1).stores({
      exercises: 'id, name, createdAt, updatedAt',
      splitDays: 'id, dayIndex, type, mealPlanId',
      splitConfig: 'id',
      mealPlans: 'id, name',
    });

    this.version(2)
      .stores({
        exercises: 'id, name, createdAt, updatedAt',
        splitDays: 'id, dayIndex, type, mealPlanId',
        splitConfig: 'id',
        mealPlans: 'id, name',
        workoutSessions: 'id, &date, splitDayId, isRestOverride',
        exerciseSessions: 'id, workoutSessionId, exerciseId, orderIndex, [workoutSessionId+orderIndex]',
        workoutSets: 'id, exerciseSessionId, setNumber, completedAt, [exerciseSessionId+setNumber]',
      })
      .upgrade(async (tx) => {
        const configTable = tx.table<SplitConfig>('splitConfig');
        await configTable.toCollection().modify((config) => {
          if (!config.cycleStartDate) {
            const anchorDate = config.updatedAt ? new Date(config.updatedAt) : new Date();
            config.cycleStartDate = toLocalDateKey(anchorDate);
          }
        });
      });
  }
}

export function createWTrackDatabase(name: string = WTRACK_DB_NAME): WTrackDatabase {
  return new WTrackDatabase(name);
}

export const db = createWTrackDatabase();
