import {
  db,
  type BodyStatCheckIn,
  type BodyStatsGoals,
  type DailyMealLog,
  type DailyMealSlot,
  type Exercise,
  type ExerciseSession,
  type FoodItem,
  type MealTemplate,
  type NutritionGoals,
  type SplitConfig,
  type SplitDay,
  type UserProfile,
  type WorkoutSession,
  type WorkoutSet,
  type WTrackDatabase,
} from '../database/index.ts';

const SYNC_META_KEY = 'wtrack-sync-last-at';

interface CloudSyncResponse {
  serverTime: string;
  userSettings: {
    profile?: UserProfile;
    nutritionGoals?: NutritionGoals;
    bodyStatsGoals?: BodyStatsGoals;
    splitConfig?: SplitConfig;
    splitDays?: SplitDay[];
    updatedAt?: string;
  } | null;
  exercises: Array<Exercise & { deleted?: boolean }>;
  foods: Array<FoodItem & { deleted?: boolean }>;
  meals: Array<MealTemplate & { deleted?: boolean }>;
  bodyStats: Array<BodyStatCheckIn & { deleted?: boolean }>;
  workoutLogs: Array<
    WorkoutSession & {
      exerciseSessions?: Array<ExerciseSession & { sets?: WorkoutSet[] }>;
    }
  >;
  mealLogs: Array<DailyMealLog & { slots?: DailyMealSlot[] }>;
}

export function getLastSyncTimestamp(): string | null {
  try {
    return window.localStorage.getItem(SYNC_META_KEY);
  } catch {
    return null;
  }
}

export function setLastSyncTimestamp(iso: string | null): void {
  try {
    if (iso) {
      window.localStorage.setItem(SYNC_META_KEY, iso);
    } else {
      window.localStorage.removeItem(SYNC_META_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function clearLocalDatabase(database: WTrackDatabase = db): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.exercises,
      database.splitDays,
      database.splitConfig,
      database.meals,
      database.workoutSessions,
      database.exerciseSessions,
      database.workoutSets,
      database.foods,
      database.nutritionGoals,
      database.dailyMealLogs,
      database.dailyMealSlots,
      database.bodyStats,
      database.userProfile,
      database.bodyStatsGoals,
    ],
    async () => {
      await Promise.all([
        database.exercises.clear(),
        database.splitDays.clear(),
        database.splitConfig.clear(),
        database.meals.clear(),
        database.workoutSessions.clear(),
        database.exerciseSessions.clear(),
        database.workoutSets.clear(),
        database.foods.clear(),
        database.nutritionGoals.clear(),
        database.dailyMealLogs.clear(),
        database.dailyMealSlots.clear(),
        database.bodyStats.clear(),
        database.userProfile.clear(),
        database.bodyStatsGoals.clear(),
      ]);
    },
  );
  setLastSyncTimestamp(null);
}

async function buildPushPayload(since: string | null, database: WTrackDatabase = db) {
  const [
    profiles,
    nutritionGoals,
    bodyStatsGoals,
    splitConfigs,
    splitDays,
    exercises,
    foods,
    meals,
    bodyStats,
    workoutSessions,
    exerciseSessions,
    workoutSets,
    dailyMealLogs,
    dailyMealSlots,
  ] = await Promise.all([
    database.userProfile.toArray(),
    database.nutritionGoals.toArray(),
    database.bodyStatsGoals.toArray(),
    database.splitConfig.toArray(),
    database.splitDays.toArray(),
    database.exercises.toArray(),
    database.foods.toArray(),
    database.meals.toArray(),
    database.bodyStats.toArray(),
    database.workoutSessions.toArray(),
    database.exerciseSessions.toArray(),
    database.workoutSets.toArray(),
    database.dailyMealLogs.toArray(),
    database.dailyMealSlots.toArray(),
  ]);

  const isAfterSince = (iso?: string | null) => !since || (Boolean(iso) && iso! > since);

  const settingsTimestamps = [
    profiles[0]?.updatedAt,
    nutritionGoals[0]?.updatedAt,
    bodyStatsGoals[0]?.updatedAt,
    splitConfigs[0]?.updatedAt,
    ...splitDays.map((d) => d.updatedAt),
  ].filter((t): t is string => Boolean(t));

  const latestSettingsTime = settingsTimestamps.sort().at(-1);
  const hasSettings =
    profiles.length > 0 ||
    nutritionGoals.length > 0 ||
    bodyStatsGoals.length > 0 ||
    splitConfigs.length > 0 ||
    splitDays.length > 0;

  const userSettings =
    hasSettings && isAfterSince(latestSettingsTime)
      ? {
          profile: profiles[0],
          nutritionGoals: nutritionGoals[0],
          bodyStatsGoals: bodyStatsGoals[0],
          splitConfig: splitConfigs[0],
          splitDays,
          updatedAt: latestSettingsTime ?? new Date().toISOString(),
        }
      : null;

  const setsByExerciseSession = new Map<string, WorkoutSet[]>();
  for (const s of workoutSets) {
    const list = setsByExerciseSession.get(s.exerciseSessionId) ?? [];
    list.push(s);
    setsByExerciseSession.set(s.exerciseSessionId, list);
  }

  const exByWorkout = new Map<string, Array<ExerciseSession & { sets: WorkoutSet[] }>>();
  for (const es of exerciseSessions) {
    const list = exByWorkout.get(es.workoutSessionId) ?? [];
    list.push({ ...es, sets: setsByExerciseSession.get(es.id) ?? [] });
    exByWorkout.set(es.workoutSessionId, list);
  }

  const workoutLogs = workoutSessions
    .filter((ws) => isAfterSince(ws.updatedAt))
    .map((ws) => ({
      ...ws,
      exerciseSessions: exByWorkout.get(ws.id) ?? [],
    }));

  const slotsByLog = new Map<string, DailyMealSlot[]>();
  for (const slot of dailyMealSlots) {
    const list = slotsByLog.get(slot.dailyMealLogId) ?? [];
    list.push(slot);
    slotsByLog.set(slot.dailyMealLogId, list);
  }

  const mealLogs = dailyMealLogs
    .filter((log) => isAfterSince(log.updatedAt))
    .map((log) => ({
      ...log,
      slots: slotsByLog.get(log.id) ?? [],
    }));

  const filteredExercises = exercises.filter((e) => isAfterSince(e.updatedAt));
  const filteredFoods = foods.filter((f) => isAfterSince(f.updatedAt));
  const filteredMeals = meals.filter((m) => isAfterSince(m.updatedAt));
  const filteredBodyStats = bodyStats.filter((b) => isAfterSince(b.updatedAt));

  const hasChanges =
    Boolean(userSettings) ||
    filteredExercises.length > 0 ||
    filteredFoods.length > 0 ||
    filteredMeals.length > 0 ||
    filteredBodyStats.length > 0 ||
    workoutLogs.length > 0 ||
    mealLogs.length > 0;

  return {
    hasChanges,
    payload: {
      userSettings,
      exercises: filteredExercises,
      foods: filteredFoods,
      meals: filteredMeals,
      bodyStats: filteredBodyStats,
      workoutLogs,
      mealLogs,
    },
  };
}

async function applyCloudDelta(
  data: CloudSyncResponse,
  database: WTrackDatabase = db,
): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.exercises,
      database.splitDays,
      database.splitConfig,
      database.meals,
      database.workoutSessions,
      database.exerciseSessions,
      database.workoutSets,
      database.foods,
      database.nutritionGoals,
      database.dailyMealLogs,
      database.dailyMealSlots,
      database.bodyStats,
      database.userProfile,
      database.bodyStatsGoals,
    ],
    async () => {
      if (data.userSettings) {
        const s = data.userSettings;
        if (s.profile) await database.userProfile.put(s.profile);
        if (s.nutritionGoals) await database.nutritionGoals.put(s.nutritionGoals);
        if (s.bodyStatsGoals) await database.bodyStatsGoals.put(s.bodyStatsGoals);
        if (s.splitConfig) await database.splitConfig.put(s.splitConfig);
        if (Array.isArray(s.splitDays) && s.splitDays.length > 0) {
          await database.splitDays.clear();
          await database.splitDays.bulkPut(s.splitDays);
        }
      }

      for (const ex of data.exercises ?? []) {
        if (ex.deleted) {
          await database.exercises.delete(ex.id);
        } else {
          const { deleted: _d, ...clean } = ex;
          await database.exercises.put(clean);
        }
      }

      for (const food of data.foods ?? []) {
        if (food.deleted) {
          await database.foods.delete(food.id);
        } else {
          const { deleted: _d, ...clean } = food;
          await database.foods.put(clean);
        }
      }

      for (const meal of data.meals ?? []) {
        if (meal.deleted) {
          await database.meals.delete(meal.id);
        } else {
          const { deleted: _d, ...clean } = meal;
          await database.meals.put(clean);
        }
      }

      for (const stat of data.bodyStats ?? []) {
        if (stat.deleted) {
          await database.bodyStats.delete(stat.id);
        } else {
          const { deleted: _d, ...clean } = stat;
          await database.bodyStats.put(clean);
        }
      }

      for (const wl of data.workoutLogs ?? []) {
        const { exerciseSessions = [], ...session } = wl;
        await database.workoutSessions.put(session);
        for (const es of exerciseSessions) {
          const { sets = [], ...exSession } = es;
          await database.exerciseSessions.put(exSession);
          if (sets.length > 0) {
            await database.workoutSets.bulkPut(sets);
          }
        }
      }

      for (const ml of data.mealLogs ?? []) {
        const { slots = [], ...log } = ml;
        await database.dailyMealLogs.put(log);
        if (slots.length > 0) {
          await database.dailyMealSlots.bulkPut(slots);
        }
      }
    },
  );
}

export async function syncWithCloud(database: WTrackDatabase = db): Promise<string> {
  const since = getLastSyncTimestamp();
  const { hasChanges, payload } = await buildPushPayload(since, database);

  if (hasChanges) {
    const pushRes = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    if (!pushRes.ok) {
      const errBody = (await pushRes.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to upload local changes.');
    }
  }

  const pullUrl = since ? `/api/sync?since=${encodeURIComponent(since)}` : '/api/sync';
  const pullRes = await fetch(pullUrl, {
    method: 'GET',
    credentials: 'include',
  });
  if (!pullRes.ok) {
    const errBody = (await pullRes.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'Failed to fetch cloud updates.');
  }

  const delta = (await pullRes.json()) as CloudSyncResponse;
  await applyCloudDelta(delta, database);
  setLastSyncTimestamp(delta.serverTime);
  return delta.serverTime;
}
