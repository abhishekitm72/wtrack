import { generateId } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import type { ExerciseSession } from '../types.ts';

export async function getExerciseSessionsForWorkout(
  workoutSessionId: string,
  database: WTrackDatabase = db,
): Promise<ExerciseSession[]> {
  const rows = await database.exerciseSessions
    .where('workoutSessionId')
    .equals(workoutSessionId)
    .toArray();
  return rows.sort((a, b) => a.orderIndex - b.orderIndex);
}

export async function toggleExerciseCompletion(
  exerciseSessionId: string,
  isCompleted: boolean,
  database: WTrackDatabase = db,
): Promise<ExerciseSession> {
  return database.transaction('rw', database.exerciseSessions, async () => {
    const existing = await database.exerciseSessions.get(exerciseSessionId);
    if (!existing) {
      throw new Error('Exercise session not found.');
    }
    const updated: ExerciseSession = {
      ...existing,
      isCompleted,
      updatedAt: new Date().toISOString(),
    };
    await database.exerciseSessions.put(updated);
    return updated;
  });
}

/**
 * Adds selected library exercises as extra exercises (`isExtra = true`) to a workout session,
 * preserving the exact selection order without altering the underlying Split configuration.
 */
export async function addExtraExercisesToSession(
  workoutSessionId: string,
  exerciseIds: readonly string[],
  database: WTrackDatabase = db,
): Promise<ExerciseSession[]> {
  return database.transaction(
    'rw',
    database.workoutSessions,
    database.exercises,
    database.exerciseSessions,
    async () => {
      const workoutSession = await database.workoutSessions.get(workoutSessionId);
      if (!workoutSession) {
        throw new Error('Workout session not found.');
      }

      const existing = (
        await database.exerciseSessions
          .where('workoutSessionId')
          .equals(workoutSessionId)
          .toArray()
      ).sort((a, b) => a.orderIndex - b.orderIndex);

      const maxOrder = existing.reduce((max, item) => Math.max(max, item.orderIndex), -1);
      const exercises = await database.exercises.bulkGet([...exerciseIds]);
      const now = new Date().toISOString();

      const additions: ExerciseSession[] = [];
      exerciseIds.forEach((_exerciseId, idx) => {
        const exercise = exercises[idx];
        if (!exercise) {
          return;
        }
        additions.push({
          id: generateId(),
          workoutSessionId,
          exerciseId: exercise.id,
          exerciseName: exercise.name,
          defaultSets: exercise.defaultSets,
          orderIndex: maxOrder + 1 + additions.length,
          isExtra: true,
          isCompleted: false,
          createdAt: now,
          updatedAt: now,
        });
      });

      if (additions.length > 0) {
        await database.exerciseSessions.bulkAdd(additions);
      }

      return [...existing, ...additions];
    },
  );
}
