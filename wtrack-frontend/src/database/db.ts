import Dexie, { type EntityTable } from 'dexie';
import { WTRACK_DB_NAME } from '../constants/split.constants.ts';
import { toLocalDateKey } from '../utils/date.ts';
import { generateId } from '../utils/id.ts';
import type {
  AppleIntegrationSettings,
  BodyStatCheckIn,
  BodyStatsGoals,
  DailyMealLog,
  DailyMealSlot,
  Exercise,
  ExerciseSession,
  FoodItem,
  MealFoodItem,
  MealTemplate,
  NutritionGoals,
  SplitConfig,
  SplitDay,
  UserProfile,
  WorkoutSession,
  WorkoutSet,
} from './types.ts';

interface LegacyMealPlanRecord {
  id: string;
  name: string;
  slots?: Array<{
    id?: string;
    title?: string;
    slotType?: string;
    time?: string;
    order?: number;
    items?: MealFoodItem[];
  }>;
  createdAt?: string;
  updatedAt?: string;
}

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
        const mealPlansTable = tx.table<LegacyMealPlanRecord>('mealPlans');
        await mealPlansTable.toCollection().modify((plan) => {
          if (!Array.isArray(plan.slots)) {
            plan.slots = [];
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

    this.version(6)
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
        dailyMealSlots: 'id, dailyMealLogId, planSlotId, orderIndex, [dailyMealLogId+orderIndex]',
        bodyStats: 'id, date, createdAt',
        userProfile: 'id',
        bodyStatsGoals: 'id',
        appleIntegration: 'id',
      })
      .upgrade(async (tx) => {
        const formatLegacySlotTitle = (slotType: string): string =>
          slotType
            .replace(/([a-z])(\d)/gi, '$1 $2')
            .split('-')
            .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
            .join(' ');

        const mealPlansTable = tx.table<LegacyMealPlanRecord>('mealPlans');
        await mealPlansTable.toCollection().modify((plan) => {
          const rawSlots = Array.isArray(plan.slots) ? plan.slots : [];
          const migrated: NonNullable<LegacyMealPlanRecord['slots']> = [];
          rawSlots.forEach((raw) => {
            const items = Array.isArray(raw.items) ? raw.items : [];
            if (typeof raw.id === 'string' && typeof raw.title === 'string') {
              migrated.push({
                id: raw.id,
                title: raw.title,
                time: typeof raw.time === 'string' ? raw.time : '',
                order: migrated.length,
                items,
              });
            } else if (items.length > 0) {
              const legacyType = typeof raw.slotType === 'string' ? raw.slotType : 'meal';
              migrated.push({
                id: generateId(),
                title: formatLegacySlotTitle(legacyType) || `Meal ${migrated.length + 1}`,
                time: '',
                order: migrated.length,
                items,
              });
            }
          });
          plan.slots = migrated;
        });

        const dailySlotsTable = tx.table<DailyMealSlot>('dailyMealSlots');
        await dailySlotsTable.toCollection().modify((slot) => {
          const mutable = slot as unknown as Record<string, unknown>;
          if (typeof mutable.planSlotId !== 'string') {
            mutable.planSlotId = null;
          }
          if (typeof mutable.time !== 'string') {
            mutable.time = '';
          }
          delete mutable.slotType;
        });
      });

    this.version(7)
      .stores({
        exercises: 'id, name, createdAt, updatedAt',
        splitDays: 'id, dayIndex, type, mealPlanId',
        splitConfig: 'id',
        mealPlans: 'id, name',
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
      })
      .upgrade(async (tx) => {
        const now = new Date().toISOString();
        const legacyPlans = await tx.table<LegacyMealPlanRecord>('mealPlans').toArray();
        const mealsTable = tx.table<MealTemplate>('meals');
        const existingMealsCount = await mealsTable.count();

        if (existingMealsCount === 0 && legacyPlans.length > 0) {
          const migratedMeals: MealTemplate[] = [];
          const seenIds = new Set<string>();

          for (const plan of legacyPlans) {
            const slots = (plan.slots ?? []).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
            for (const slot of slots) {
              if (!slot.title) continue;
              const id = slot.id && !seenIds.has(slot.id) ? slot.id : generateId();
              seenIds.add(id);
              migratedMeals.push({
                id,
                title: slot.title,
                time: typeof slot.time === 'string' ? slot.time : '',
                order: migratedMeals.length,
                items: (slot.items ?? []).map((item, idx) => ({ ...item, order: idx })),
                createdAt: plan.createdAt ?? now,
                updatedAt: plan.updatedAt ?? now,
              });
            }
          }

          if (migratedMeals.length > 0) {
            await mealsTable.bulkAdd(migratedMeals);
          }
        }

        await tx.table<LegacyMealPlanRecord>('mealPlans').clear();

        await tx.table<SplitDay>('splitDays').toCollection().modify((day) => {
          day.mealPlanId = null;
        });
      });
  }
}

export function createWTrackDatabase(name: string = WTRACK_DB_NAME): WTrackDatabase {
  return new WTrackDatabase(name);
}

export const db = createWTrackDatabase();
