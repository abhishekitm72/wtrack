import Dexie, { type EntityTable } from 'dexie';
import { STANDARD_MEAL_SLOTS } from '../constants/nutrition.constants.ts';
import { WTRACK_DB_NAME } from '../constants/split.constants.ts';
import { toLocalDateKey } from '../utils/date.ts';
import type {
  AppleIntegrationSettings,
  BodyStatCheckIn,
  BodyStatsGoals,
  DailyMealLog,
  DailyMealSlot,
  Exercise,
  ExerciseSession,
  FoodItem,
  MealPlan,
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
  mealPlans!: EntityTable<MealPlan, 'id'>;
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

    this.version(3)
      .stores({
        exercises: 'id, name, createdAt, updatedAt',
        splitDays: 'id, dayIndex, type, mealPlanId',
        splitConfig: 'id',
        mealPlans: 'id, name',
        workoutSessions: 'id, &date, splitDayId, isRestOverride',
        exerciseSessions: 'id, workoutSessionId, exerciseId, orderIndex, [workoutSessionId+orderIndex]',
        workoutSets: 'id, exerciseSessionId, setNumber, completedAt, [exerciseSessionId+setNumber]',
        foods: 'id, name, createdAt, updatedAt',
        nutritionGoals: 'id',
        dailyMealLogs: 'id, &date, mealPlanId',
        dailyMealSlots: 'id, dailyMealLogId, slotType, orderIndex, [dailyMealLogId+orderIndex]',
      })
      .upgrade(async (tx) => {
        const mealPlansTable = tx.table<MealPlan>('mealPlans');
        await mealPlansTable.toCollection().modify((plan) => {
          if (!Array.isArray(plan.slots)) {
            plan.slots = STANDARD_MEAL_SLOTS.map(({ slotType }) => ({
              slotType,
              items: [],
            }));
          }
        });
      });

    this.version(4).stores({
      exercises: 'id, name, createdAt, updatedAt',
      splitDays: 'id, dayIndex, type, mealPlanId',
      splitConfig: 'id',
      mealPlans: 'id, name',
      workoutSessions: 'id, &date, splitDayId, isRestOverride',
      exerciseSessions: 'id, workoutSessionId, exerciseId, orderIndex, [workoutSessionId+orderIndex]',
      workoutSets: 'id, exerciseSessionId, setNumber, completedAt, [exerciseSessionId+setNumber]',
      foods: 'id, name, createdAt, updatedAt',
      nutritionGoals: 'id',
      dailyMealLogs: 'id, &date, mealPlanId',
      dailyMealSlots: 'id, dailyMealLogId, slotType, orderIndex, [dailyMealLogId+orderIndex]',
      bodyStats: 'id, date, createdAt',
    });

    this.version(5).stores({
      exercises: 'id, name, createdAt, updatedAt',
      splitDays: 'id, dayIndex, type, mealPlanId',
      splitConfig: 'id',
      mealPlans: 'id, name',
      workoutSessions: 'id, &date, splitDayId, isRestOverride',
      exerciseSessions: 'id, workoutSessionId, exerciseId, orderIndex, [workoutSessionId+orderIndex]',
      workoutSets: 'id, exerciseSessionId, setNumber, completedAt, [exerciseSessionId+setNumber]',
      foods: 'id, name, createdAt, updatedAt',
      nutritionGoals: 'id',
      dailyMealLogs: 'id, &date, mealPlanId',
      dailyMealSlots: 'id, dailyMealLogId, slotType, orderIndex, [dailyMealLogId+orderIndex]',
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
