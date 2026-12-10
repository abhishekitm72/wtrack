import { ACTIVE_SPLIT_CONFIG_ID, DEFAULT_EXERCISE_SETS } from '../../constants/split.constants.ts';
import { MAX_EXERCISE_HISTORY_SESSIONS } from '../../constants/workout.constants.ts';
import { getSplitDayDisplayName } from '../../features/split/services/split.service.ts';
import {
  resolveScheduledSplitDay,
  type ResolvedSplitDay,
} from '../../features/today/services/splitCycle.service.ts';
import { getWeekdayIndex, toLocalDateKey } from '../../utils/date.ts';
import { plannedExerciseSessionId, workoutSessionIdForDate } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import type {
  Exercise,
  ExerciseHistorySession,
  ExerciseSession,
  WorkoutSession,
  WorkoutSet,
} from '../types.ts';
import { recordSyncDeletions } from './syncDeletion.repository.ts';
import { getExerciseHistory } from './workoutSet.repository.ts';

export type TodayWorkoutStatus = 'no-split' | 'workout' | 'scheduled-rest' | 'rest-override';

export interface TodayWorkoutSnapshot {
  date: string;
  status: TodayWorkoutStatus;
  session: WorkoutSession | null;
  resolvedSplitDay: ResolvedSplitDay | null;
  exerciseSessions: ExerciseSession[];
  setsByExerciseSessionId: Record<string, WorkoutSet[]>;
  historyByExerciseId: Record<string, ExerciseHistorySession[]>;
  exercisesById: Record<string, Exercise>;
  allExercises: Exercise[];
  isNewlyInitialized: boolean;
}

export async function getAllRestOverrideDates(database: WTrackDatabase = db): Promise<string[]> {
  const all = await database.workoutSessions.toArray();
  return all
    .filter((session) => session.isRestOverride)
    .map((session) => session.date)
    .sort();
}

/**
 * Resolves today's scheduled split day, creates or loads today's unique WorkoutSession,
 * synchronizes planned exercises without overwriting progress or duplicating records,
 * and returns a fully hydrated snapshot for rendering Today → Workout.
 */
export async function resolveAndSyncTodaySession(
  dateKey: string = toLocalDateKey(new Date()),
  database: WTrackDatabase = db,
): Promise<TodayWorkoutSnapshot> {
  const syncResult = await database.transaction(
    'rw',
    [
      database.splitConfig,
      database.splitDays,
      database.exercises,
      database.workoutSessions,
      database.exerciseSessions,
      database.workoutSets,
      database.syncDeletions,
    ],
    async () => {
      const [config, rawDays, allExercises, allSessions] = await Promise.all([
        database.splitConfig.get(ACTIVE_SPLIT_CONFIG_ID),
        database.splitDays.orderBy('dayIndex').toArray(),
        database.exercises.toArray(),
        database.workoutSessions.toArray(),
      ]);

      const sortedExercises = [...allExercises].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      );
      const exerciseMap = new Map(sortedExercises.map((e) => [e.id, e]));

      if (rawDays.length === 0) {
        return {
          status: 'no-split' as TodayWorkoutStatus,
          session: null,
          resolvedSplitDay: null,
          exerciseSessions: [] as ExerciseSession[],
          setsByExerciseSessionId: {} as Record<string, WorkoutSet[]>,
          allExercises: sortedExercises,
          isNewlyInitialized: false,
        };
      }

      const cycleStartDate = config?.cycleStartDate ?? dateKey;
      const restOverrideDates = allSessions
        .filter((s) => s.isRestOverride)
        .map((s) => s.date);

      const resolved = resolveScheduledSplitDay({
        targetDate: dateKey,
        cycleStartDate,
        days: rawDays,
        restOverrideDates,
      });

      if (!resolved) {
        return {
          status: 'no-split' as TodayWorkoutStatus,
          session: null,
          resolvedSplitDay: null,
          exerciseSessions: [] as ExerciseSession[],
          setsByExerciseSessionId: {} as Record<string, WorkoutSet[]>,
          allExercises: sortedExercises,
          isNewlyInitialized: false,
        };
      }

      const now = new Date().toISOString();
      const splitDay = resolved.splitDay;
      const expectedWorkoutName = getSplitDayDisplayName(splitDay);

      let session = await database.workoutSessions.where('date').equals(dateKey).first();
      let isNewlyInitialized = false;

      if (!session) {
        isNewlyInitialized = true;
        session = {
          id: workoutSessionIdForDate(dateKey),
          date: dateKey,
          workoutName: expectedWorkoutName,
          weekdayIndex: getWeekdayIndex(dateKey),
          splitDayId: splitDay.id,
          cycleDayIndex: resolved.cycleDayIndex,
          isManualRoutineOverride: false,
          isRestOverride: false,
          createdAt: now,
          updatedAt: now,
        };
        await database.workoutSessions.add(session);
      }

      const existingExerciseSessions = (
        await database.exerciseSessions
          .where('workoutSessionId')
          .equals(session.id)
          .toArray()
      ).sort((a, b) => a.orderIndex - b.orderIndex);

      const existingSetsList = await Promise.all(
        existingExerciseSessions.map((es) =>
          database.workoutSets.where('exerciseSessionId').equals(es.id).toArray(),
        ),
      );

      const setsMap = new Map<string, WorkoutSet[]>();
      existingExerciseSessions.forEach((es, idx) => {
        setsMap.set(
          es.id,
          existingSetsList[idx].sort((a, b) => a.setNumber - b.setNumber),
        );
      });

      let finalExerciseSessions: ExerciseSession[] = existingExerciseSessions;

      if (!session.isRestOverride) {
        const existingPlanned = existingExerciseSessions.filter((es) => !es.isExtra);
        const existingExtras = existingExerciseSessions.filter((es) => es.isExtra);

        const hasAnyCompletedOrLogged = existingPlanned.some(
          (es) => es.isCompleted || (setsMap.get(es.id)?.length ?? 0) > 0,
        );

        // Update session metadata if split changed and user hasn't locked completed history under another name
        if (
          !hasAnyCompletedOrLogged &&
          (session.splitDayId !== splitDay.id ||
            session.cycleDayIndex !== resolved.cycleDayIndex ||
            session.workoutName !== expectedWorkoutName)
        ) {
          session = {
            ...session,
            splitDayId: splitDay.id,
            cycleDayIndex: resolved.cycleDayIndex,
            workoutName: expectedWorkoutName,
            updatedAt: now,
          };
          await database.workoutSessions.put(session);
        }

        // Queue existing planned sessions by exerciseId so we reuse without duplication
        const plannedPool = new Map<string, ExerciseSession[]>();
        for (const es of existingPlanned) {
          const bucket = plannedPool.get(es.exerciseId) ?? [];
          bucket.push(es);
          plannedPool.set(es.exerciseId, bucket);
        }

        const syncedPlanned: ExerciseSession[] = [];
        const matchedIds = new Set<string>();
        const takenIds = new Set(existingExerciseSessions.map((es) => es.id));
        const occurrences = new Map<string, number>();

        if (splitDay.type === 'workout') {
          const orderedAssignments = [...splitDay.exercises].sort((a, b) => a.order - b.order);

          for (const assignment of orderedAssignments) {
            const libExercise = exerciseMap.get(assignment.exerciseId);
            if (!libExercise) {
              continue;
            }
            const occurrence = occurrences.get(libExercise.id) ?? 0;
            occurrences.set(libExercise.id, occurrence + 1);
            const bucket = plannedPool.get(assignment.exerciseId);
            const reused = bucket?.shift();
            if (reused) {
              matchedIds.add(reused.id);
              syncedPlanned.push({
                ...reused,
                exerciseName: libExercise.name,
                defaultSets: assignment.sets ?? libExercise.defaultSets ?? DEFAULT_EXERCISE_SETS,
              });
            } else {
              // Same id on every device for this day's planned exercise (see utils/id.ts)
              let nextOccurrence = occurrence;
              let id = plannedExerciseSessionId(dateKey, libExercise.id, nextOccurrence);
              while (takenIds.has(id)) {
                nextOccurrence += 1;
                id = plannedExerciseSessionId(dateKey, libExercise.id, nextOccurrence);
              }
              takenIds.add(id);
              const created: ExerciseSession = {
                id,
                workoutSessionId: session.id,
                exerciseId: libExercise.id,
                exerciseName: libExercise.name,
                defaultSets: assignment.sets ?? libExercise.defaultSets ?? DEFAULT_EXERCISE_SETS,
                orderIndex: syncedPlanned.length,
                isExtra: false,
                isCompleted: false,
                createdAt: now,
                updatedAt: now,
              };
              syncedPlanned.push(created);
              setsMap.set(created.id, []);
            }
          }
        }

        // Handle unmatched previously planned exercises:
        // preserve those with logged sets or completion state; remove untouched ones.
        const toDeleteIds: string[] = [];
        for (const es of existingPlanned) {
          if (matchedIds.has(es.id)) {
            continue;
          }
          const loggedCount = setsMap.get(es.id)?.length ?? 0;
          if (es.isCompleted || loggedCount > 0) {
            syncedPlanned.push(es);
          } else {
            toDeleteIds.push(es.id);
            setsMap.delete(es.id);
          }
        }

        if (toDeleteIds.length > 0) {
          await database.exerciseSessions.bulkDelete(toDeleteIds);
          await recordSyncDeletions('exerciseSessions', toDeleteIds, database);
        }

        // Combine planned exercises (in split order) followed by extra exercises (in preserved order)
        finalExerciseSessions = [...syncedPlanned, ...existingExtras].map((es, index) => ({
          ...es,
          orderIndex: index,
        }));

        if (finalExerciseSessions.length > 0) {
          await database.exerciseSessions.bulkPut(finalExerciseSessions);
        }
      }

      const setsByExerciseSessionId: Record<string, WorkoutSet[]> = {};
      for (const es of finalExerciseSessions) {
        setsByExerciseSessionId[es.id] = setsMap.get(es.id) ?? [];
      }

      const status: TodayWorkoutStatus = session.isRestOverride
        ? 'rest-override'
        : resolved.isScheduledRest
          ? 'scheduled-rest'
          : 'workout';

      return {
        status,
        session,
        resolvedSplitDay: resolved,
        exerciseSessions: finalExerciseSessions,
        setsByExerciseSessionId,
        allExercises: sortedExercises,
        isNewlyInitialized,
      };
    },
  );

  // Hydrate exercise library lookup and last 3 historical sessions per exercise
  const exercisesById: Record<string, Exercise> = {};
  for (const exercise of syncResult.allExercises) {
    exercisesById[exercise.id] = exercise;
  }

  const historyByExerciseId: Record<string, ExerciseHistorySession[]> = {};
  const uniqueExerciseIds = Array.from(
    new Set(syncResult.exerciseSessions.map((es) => es.exerciseId)),
  );

  await Promise.all(
    uniqueExerciseIds.map(async (exerciseId) => {
      historyByExerciseId[exerciseId] = await getExerciseHistory(
        exerciseId,
        syncResult.session?.id ?? null,
        MAX_EXERCISE_HISTORY_SESSIONS,
        database,
      );
    }),
  );

  return {
    date: dateKey,
    status: syncResult.status,
    session: syncResult.session,
    resolvedSplitDay: syncResult.resolvedSplitDay,
    exerciseSessions: syncResult.exerciseSessions,
    setsByExerciseSessionId: syncResult.setsByExerciseSessionId,
    historyByExerciseId,
    exercisesById,
    allExercises: syncResult.allExercises,
    isNewlyInitialized: syncResult.isNewlyInitialized,
  };
}

/**
 * Marks today's session as an unplanned rest day (`isRestOverride = true`):
 * - Deletes planned ExerciseSessions (`isExtra = false`) and all their WorkoutSets
 * - Preserves extra ExerciseSessions (`isExtra = true`) and their WorkoutSets
 * - Shifts subsequent split days forward by 1 day via rest-override dates
 */
export async function markTodayAsRestOverride(
  dateKey: string = toLocalDateKey(new Date()),
  database: WTrackDatabase = db,
): Promise<TodayWorkoutSnapshot> {
  await database.transaction(
    'rw',
    [
      database.workoutSessions,
      database.exerciseSessions,
      database.workoutSets,
      database.syncDeletions,
    ],
    async () => {
      const session = await database.workoutSessions.where('date').equals(dateKey).first();
      if (!session) {
        throw new Error('No workout session found for today.');
      }

      const exerciseSessions = await database.exerciseSessions
        .where('workoutSessionId')
        .equals(session.id)
        .toArray();

      const plannedIds = exerciseSessions
        .filter((es) => !es.isExtra)
        .map((es) => es.id);

      if (plannedIds.length > 0) {
        const setsToDelete = await database.workoutSets
          .where('exerciseSessionId')
          .anyOf(plannedIds)
          .primaryKeys();
        if (setsToDelete.length > 0) {
          await database.workoutSets.bulkDelete(setsToDelete);
          await recordSyncDeletions('workoutSets', setsToDelete, database);
        }
        await database.exerciseSessions.bulkDelete(plannedIds);
        await recordSyncDeletions('exerciseSessions', plannedIds, database);
      }

      // Normalize remaining extra exercises order
      const extras = exerciseSessions
        .filter((es) => es.isExtra)
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .map((es, index) => ({ ...es, orderIndex: index }));

      if (extras.length > 0) {
        await database.exerciseSessions.bulkPut(extras);
      }

      await database.workoutSessions.put({
        ...session,
        isRestOverride: true,
        updatedAt: new Date().toISOString(),
      });
    },
  );

  return resolveAndSyncTodaySession(dateKey, database);
}

/**
 * Undoes an active rest-day override on today's session, restoring the scheduled workout
 * and re-synchronizing planned exercises without duplicating extra exercises.
 */
export async function undoRestOverride(
  dateKey: string = toLocalDateKey(new Date()),
  database: WTrackDatabase = db,
): Promise<TodayWorkoutSnapshot> {
  await database.transaction('rw', database.workoutSessions, async () => {
    const session = await database.workoutSessions.where('date').equals(dateKey).first();
    if (!session) {
      throw new Error('No workout session found for today.');
    }

    await database.workoutSessions.put({
      ...session,
      isRestOverride: false,
      updatedAt: new Date().toISOString(),
    });
  });

  return resolveAndSyncTodaySession(dateKey, database);
}

export interface WorkoutSessionMetrics {
  session: WorkoutSession;
  totalExercises: number;
  completedExercises: number;
  totalSets: number;
  totalVolumeKg: number;
  hasWorkoutActivity: boolean;
}

/**
 * Loads all WorkoutSessions within `[startDate, endDate]` inclusive along with
 * per-session exercise completion, set counts, and logged training volume (kg).
 */
export async function getWorkoutRangeSessions(
  startDate: string,
  endDate: string,
  database: WTrackDatabase = db,
): Promise<WorkoutSessionMetrics[]> {
  const sessions = await database.workoutSessions
    .where('date')
    .between(startDate, endDate, true, true)
    .toArray();

  if (sessions.length === 0) {
    return [];
  }

  const sessionIds = sessions.map((s) => s.id);
  const exerciseSessions = await database.exerciseSessions
    .where('workoutSessionId')
    .anyOf(sessionIds)
    .toArray();

  const exerciseSessionIds = exerciseSessions.map((es) => es.id);
  const sets =
    exerciseSessionIds.length > 0
      ? await database.workoutSets
          .where('exerciseSessionId')
          .anyOf(exerciseSessionIds)
          .toArray()
      : [];

  const setsByEsId = new Map<string, WorkoutSet[]>();
  for (const s of sets) {
    const list = setsByEsId.get(s.exerciseSessionId) ?? [];
    list.push(s);
    setsByEsId.set(s.exerciseSessionId, list);
  }

  const esBySessionId = new Map<string, ExerciseSession[]>();
  for (const es of exerciseSessions) {
    const list = esBySessionId.get(es.workoutSessionId) ?? [];
    list.push(es);
    esBySessionId.set(es.workoutSessionId, list);
  }

  return sessions
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((session) => {
      const list = esBySessionId.get(session.id) ?? [];
      let completedExercises = 0;
      let totalSets = 0;
      let totalVolumeKg = 0;

      for (const es of list) {
        if (es.isCompleted) {
          completedExercises += 1;
        }
        const esSets = setsByEsId.get(es.id) ?? [];
        totalSets += esSets.length;
        for (const set of esSets) {
          totalVolumeKg += set.weightKg * set.reps;
        }
      }

      return {
        session,
        totalExercises: list.length,
        completedExercises,
        totalSets,
        totalVolumeKg: Math.round(totalVolumeKg),
        hasWorkoutActivity: completedExercises > 0 || totalSets > 0,
      };
    });
}
