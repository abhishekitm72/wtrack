import Dexie, { type EntityTable } from 'dexie';
import { WTRACK_DB_NAME } from '../constants/split.constants.ts';
import type {
  AppleIntegrationSettings,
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
  appleIntegration!: EntityTable<AppleIntegrationSettings, 'id'>;

  constructor(name: string = WTRACK_DB_NAME) {
    super(name);

    this.version(8).stores({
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
      appleIntegration: 'id',
    });
  }
}

export function createWTrackDatabase(name: string = WTRACK_DB_NAME): WTrackDatabase {
  return new WTrackDatabase(name);
}

export const db = createWTrackDatabase();
