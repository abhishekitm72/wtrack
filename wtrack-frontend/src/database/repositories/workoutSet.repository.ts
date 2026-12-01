import {
  MAX_EXERCISE_HISTORY_SESSIONS,
  MAX_SET_REPS,
  MAX_SET_WEIGHT_KG,
  MIN_SET_REPS,
  MIN_SET_WEIGHT_KG,
} from '../../constants/workout.constants.ts';
import { computeNextSetPrefill } from '../../features/today/services/exerciseHistory.service.ts';
import { generateId } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import type { ExerciseHistorySession, WorkoutSet } from '../types.ts';

function validateWeightKg(weightKg: number): number {
  if (!Number.isFinite(weightKg) || weightKg < MIN_SET_WEIGHT_KG || weightKg > MAX_SET_WEIGHT_KG) {
    throw new Error(
      `Weight must be between ${MIN_SET_WEIGHT_KG} and ${MAX_SET_WEIGHT_KG} kg.`,
    );
  }
  return Math.round(weightKg * 100) / 100;
}

function validateReps(reps: number): number {
  if (!Number.isInteger(reps) || reps < MIN_SET_REPS || reps > MAX_SET_REPS) {
    throw new Error(`Repetitions must be a whole number between ${MIN_SET_REPS} and ${MAX_SET_REPS}.`);
  }
  return reps;
}

export async function getSetsForExerciseSession(
  exerciseSessionId: string,
  database: WTrackDatabase = db,
): Promise<WorkoutSet[]> {
  const sets = await database.workoutSets
    .where('exerciseSessionId')
    .equals(exerciseSessionId)
    .toArray();
  return sets.sort((a, b) => a.setNumber - b.setNumber);
}

/**
 * Returns up to `limit` most recent non-empty historical sessions for `exerciseId`,
 * excluding `excludeWorkoutSessionId`, sorted newest-first by local date.
 */
export async function getExerciseHistory(
  exerciseId: string,
  excludeWorkoutSessionId: string | null,
  limit: number = MAX_EXERCISE_HISTORY_SESSIONS,
  database: WTrackDatabase = db,
): Promise<ExerciseHistorySession[]> {
  const matchingExerciseSessions = await database.exerciseSessions
    .where('exerciseId')
    .equals(exerciseId)
    .toArray();

  const candidateSessions = matchingExerciseSessions.filter(
    (es) => es.workoutSessionId !== excludeWorkoutSessionId,
  );
  if (candidateSessions.length === 0) {
    return [];
  }

  const workoutSessionIds = Array.from(new Set(candidateSessions.map((es) => es.workoutSessionId)));
  const workoutSessions = await database.workoutSessions.bulkGet(workoutSessionIds);
  const workoutSessionMap = new Map(
    workoutSessions
      .filter((ws): ws is NonNullable<typeof ws> => Boolean(ws))
      .map((ws) => [ws.id, ws]),
  );

  const history: ExerciseHistorySession[] = [];

  for (const es of candidateSessions) {
    const parent = workoutSessionMap.get(es.workoutSessionId);
    if (!parent) {
      continue;
    }
    const sets = await database.workoutSets
      .where('exerciseSessionId')
      .equals(es.id)
      .toArray();
    if (sets.length === 0) {
      continue;
    }
    history.push({
      workoutSessionId: parent.id,
      date: parent.date,
      sets: sets.sort((a, b) => a.setNumber - b.setNumber),
    });
  }

  // Sort newest first by local calendar date (and created order as tie-breaker)
  history.sort((a, b) => b.date.localeCompare(a.date));

  return history.slice(0, limit);
}

export async function addSetToExerciseSession(
  exerciseSessionId: string,
  database: WTrackDatabase = db,
): Promise<WorkoutSet> {
  return database.transaction(
    'rw',
    database.exerciseSessions,
    database.workoutSessions,
    database.workoutSets,
    async () => {
      const exerciseSession = await database.exerciseSessions.get(exerciseSessionId);
      if (!exerciseSession) {
        throw new Error('Exercise session not found.');
      }

      const existingSets = (
        await database.workoutSets
          .where('exerciseSessionId')
          .equals(exerciseSessionId)
          .toArray()
      ).sort((a, b) => a.setNumber - b.setNumber);

      const history =
        existingSets.length === 0
          ? await getExerciseHistory(
              exerciseSession.exerciseId,
              exerciseSession.workoutSessionId,
              MAX_EXERCISE_HISTORY_SESSIONS,
              database,
            )
          : [];

      const prefill = computeNextSetPrefill(existingSets, history);
      const now = new Date().toISOString();
      const newSet: WorkoutSet = {
        id: generateId(),
        exerciseSessionId,
        setNumber: existingSets.length + 1,
        weightKg: validateWeightKg(prefill.weightKg),
        reps: validateReps(prefill.reps),
        completedAt: now,
        updatedAt: now,
      };

      await database.workoutSets.add(newSet);
      return newSet;
    },
  );
}

/**
 * Ensures `targetCount` (defaults to the exercise's configured defaultSets) sets exist.
 * If some sets already exist, appends only the remaining sets needed rather than duplicating.
 */
export async function logDefaultSetsForExerciseSession(
  exerciseSessionId: string,
  targetCount?: number,
  database: WTrackDatabase = db,
): Promise<WorkoutSet[]> {
  return database.transaction(
    'rw',
    database.exerciseSessions,
    database.workoutSessions,
    database.workoutSets,
    async () => {
      const exerciseSession = await database.exerciseSessions.get(exerciseSessionId);
      if (!exerciseSession) {
        throw new Error('Exercise session not found.');
      }

      const desiredCount = targetCount ?? exerciseSession.defaultSets;
      const existingSets = (
        await database.workoutSets
          .where('exerciseSessionId')
          .equals(exerciseSessionId)
          .toArray()
      ).sort((a, b) => a.setNumber - b.setNumber);

      if (existingSets.length >= desiredCount) {
        return existingSets;
      }

      const history =
        existingSets.length === 0
          ? await getExerciseHistory(
              exerciseSession.exerciseId,
              exerciseSession.workoutSessionId,
              MAX_EXERCISE_HISTORY_SESSIONS,
              database,
            )
          : [];

      const prefill = computeNextSetPrefill(existingSets, history);
      const now = new Date().toISOString();
      const additions: WorkoutSet[] = [];

      for (let num = existingSets.length + 1; num <= desiredCount; num++) {
        additions.push({
          id: generateId(),
          exerciseSessionId,
          setNumber: num,
          weightKg: validateWeightKg(prefill.weightKg),
          reps: validateReps(prefill.reps),
          completedAt: now,
          updatedAt: now,
        });
      }

      await database.workoutSets.bulkAdd(additions);
      return [...existingSets, ...additions];
    },
  );
}

export async function updateWorkoutSet(
  setId: string,
  patch: { weightKg?: number; reps?: number },
  database: WTrackDatabase = db,
): Promise<WorkoutSet> {
  return database.transaction('rw', database.workoutSets, async () => {
    const existing = await database.workoutSets.get(setId);
    if (!existing) {
      throw new Error('Workout set not found.');
    }

    const updated: WorkoutSet = {
      ...existing,
      weightKg:
        patch.weightKg !== undefined ? validateWeightKg(patch.weightKg) : existing.weightKg,
      reps: patch.reps !== undefined ? validateReps(patch.reps) : existing.reps,
      updatedAt: new Date().toISOString(),
    };

    await database.workoutSets.put(updated);
    return updated;
  });
}

/**
 * Deletes a workout set and transactionally renumbers the remaining sets starting at 1.
 */
export async function deleteWorkoutSetAndRenumber(
  setId: string,
  database: WTrackDatabase = db,
): Promise<WorkoutSet[]> {
  return database.transaction('rw', database.workoutSets, async () => {
    const existing = await database.workoutSets.get(setId);
    if (!existing) {
      return [];
    }

    await database.workoutSets.delete(setId);

    const remaining = (
      await database.workoutSets
        .where('exerciseSessionId')
        .equals(existing.exerciseSessionId)
        .toArray()
    ).sort((a, b) => a.setNumber - b.setNumber);

    const now = new Date().toISOString();
    const renumbered = remaining.map((set, index) => ({
      ...set,
      setNumber: index + 1,
      updatedAt: now,
    }));

    if (renumbered.length > 0) {
      await database.workoutSets.bulkPut(renumbered);
    }

    return renumbered;
  });
}
