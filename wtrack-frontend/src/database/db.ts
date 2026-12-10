import Dexie, { type EntityTable } from 'dexie';
import { WTRACK_DB_NAME } from '../constants/split.constants.ts';
import { dailyMealLogIdForDate, workoutSessionIdForDate } from '../utils/id.ts';
import type {
  BodyStatCheckIn,
  BodyStatsGoals,
  DailyMealLog,
  DailyMealSlot,
  Exercise,
  ExerciseSession,
  FoodItem,
  MealTemplate,
  NutritionGoals,
  SplitConfig,
  SplitDay,
  SyncDeletion,
  UserProfile,
  WorkoutSession,
  WorkoutSet,
} from './types.ts';

export class WTrackDatabase extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  splitDays!: EntityTable<SplitDay, 'id'>;
  splitConfig!: EntityTable<SplitConfig, 'id'>;
  meals!: EntityTable<MealTemplate, 'id'>;
  workoutSessions!: EntityTable<WorkoutSession, 'id'>;
  exerciseSessions!: EntityTable<ExerciseSession, 'id'>;
  workoutSets!: EntityTable<WorkoutSet, 'id'>;
  foods!: EntityTable<FoodItem, 'id'>;
  nutritionGoals!: EntityTable<NutritionGoals, 'id'>;
  dailyMealLogs!: EntityTable<DailyMealLog, 'id'>;
  dailyMealSlots!: EntityTable<DailyMealSlot, 'id'>;
  bodyStats!: EntityTable<BodyStatCheckIn, 'id'>;
  userProfile!: EntityTable<UserProfile, 'id'>;
  bodyStatsGoals!: EntityTable<BodyStatsGoals, 'id'>;
  syncDeletions!: EntityTable<SyncDeletion, 'key'>;

  constructor(name: string = WTRACK_DB_NAME) {
    super(name);

    this.version(9).stores({
      exercises: 'id, name, createdAt, updatedAt',
      splitDays: 'id, dayIndex, type, mealPlanId',
      splitConfig: 'id',
      meals: 'id, order, updatedAt',
      workoutSessions: 'id, &date, splitDayId, isRestOverride',
      exerciseSessions: 'id, workoutSessionId, exerciseId, orderIndex, [workoutSessionId+orderIndex]',
      workoutSets: 'id, exerciseSessionId, setNumber, completedAt, [exerciseSessionId+setNumber]',
      foods: 'id, name, createdAt, updatedAt',
      nutritionGoals: 'id',
      dailyMealLogs: 'id, &date, mealPlanId',
      dailyMealSlots: 'id, dailyMealLogId, planSlotId, orderIndex, [dailyMealLogId+orderIndex]',
      bodyStats: 'id, date, createdAt',
      userProfile: 'id',
      bodyStatsGoals: 'id',
      appleIntegration: null,
    });

    this.version(10)
      .stores({
        syncDeletions: 'key, table',
      })
      .upgrade(async (tx) => {
        // A day's workout and meal log now have ids derived from the date, so two devices that
        // create the same day produce one record (see utils/id.ts). Move existing ones over.
        const sessions = await tx.table<WorkoutSession, string>('workoutSessions').toArray();
        for (const session of sessions) {
          const nextId = workoutSessionIdForDate(session.date);
          if (session.id === nextId) continue;
          await tx
            .table<ExerciseSession, string>('exerciseSessions')
            .where('workoutSessionId')
            .equals(session.id)
            .modify({ workoutSessionId: nextId });
          await tx.table('workoutSessions').delete(session.id);
          await tx.table('workoutSessions').add({ ...session, id: nextId });
        }

        const logs = await tx.table<DailyMealLog, string>('dailyMealLogs').toArray();
        for (const log of logs) {
          const nextId = dailyMealLogIdForDate(log.date);
          if (log.id === nextId) continue;
          await tx
            .table<DailyMealSlot, string>('dailyMealSlots')
            .where('dailyMealLogId')
            .equals(log.id)
            .modify({ dailyMealLogId: nextId });
          await tx.table('dailyMealLogs').delete(log.id);
          await tx.table('dailyMealLogs').add({ ...log, id: nextId });
        }
      });
  }
}

export function createWTrackDatabase(name: string = WTRACK_DB_NAME): WTrackDatabase {
  return new WTrackDatabase(name);
}

export const db = createWTrackDatabase();
