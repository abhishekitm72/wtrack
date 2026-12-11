import {
  MAX_EXERCISE_NAME_LENGTH,
  MAX_EXERCISE_NOTES_LENGTH,
  MAX_EXERCISE_REP_RANGE_LENGTH,
  MAX_EXERCISE_SETS,
  MIN_EXERCISE_SETS,
} from '../../constants/split.constants.ts';
import {
  DEFAULT_WEIGHT_STEP_KG,
  WEIGHT_STEP_OPTIONS_KG,
} from '../../constants/workout.constants.ts';
import { generateId } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import { recordSyncDeletion } from './syncDeletion.repository.ts';
import type { CreateExerciseInput, Exercise, UpdateExerciseInput } from '../types.ts';

function validateExerciseName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Exercise name is required.');
  }
  if (trimmed.length > MAX_EXERCISE_NAME_LENGTH) {
    throw new Error(`Exercise name must be at most ${MAX_EXERCISE_NAME_LENGTH} characters.`);
  }
  return trimmed;
}

function validateExerciseNotes(notes: string | undefined): string {
  const trimmed = (notes ?? '').trim();
  if (trimmed.length > MAX_EXERCISE_NOTES_LENGTH) {
    throw new Error(`Exercise notes must be at most ${MAX_EXERCISE_NOTES_LENGTH} characters.`);
  }
  return trimmed;
}

function validateDefaultSets(sets: number): number {
  if (!Number.isInteger(sets) || sets < MIN_EXERCISE_SETS || sets > MAX_EXERCISE_SETS) {
    throw new Error(
      `Default sets must be a whole number between ${MIN_EXERCISE_SETS} and ${MAX_EXERCISE_SETS}.`,
    );
  }
  return sets;
}

function validateRepRange(repRange: string | undefined): string {
  const trimmed = (repRange ?? '').trim();
  if (trimmed.length > MAX_EXERCISE_REP_RANGE_LENGTH) {
    throw new Error(`Rep range must be at most ${MAX_EXERCISE_REP_RANGE_LENGTH} characters.`);
  }
  return trimmed;
}

function validateWeightStepKg(weightStepKg: number | undefined): number {
  if (weightStepKg === undefined) return DEFAULT_WEIGHT_STEP_KG;
  if (!WEIGHT_STEP_OPTIONS_KG.some((option) => option === weightStepKg)) {
    throw new Error('Weight step must be 2.5 or 5 kg.');
  }
  return weightStepKg;
}

export async function getAllExercises(database: WTrackDatabase = db): Promise<Exercise[]> {
  const rows = await database.exercises.toArray();
  return rows
    .map((row) => ({ ...row, repRange: row.repRange ?? '' }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

export async function createExercise(
  input: CreateExerciseInput,
  database: WTrackDatabase = db,
): Promise<Exercise> {
  const name = validateExerciseName(input.name);
  const notes = validateExerciseNotes(input.notes);
  const defaultSets = validateDefaultSets(input.defaultSets);
  const repRange = validateRepRange(input.repRange);
  const weightStepKg = validateWeightStepKg(input.weightStepKg);
  const now = new Date().toISOString();

  const exercise: Exercise = {
    id: generateId(),
    name,
    notes,
    defaultSets,
    repRange,
    weightStepKg,
    createdAt: now,
    updatedAt: now,
  };

  await database.exercises.add(exercise);
  return exercise;
}

export async function updateExercise(
  id: string,
  patch: UpdateExerciseInput,
  database: WTrackDatabase = db,
): Promise<Exercise> {
  return database.transaction('rw', database.exercises, async () => {
    const existing = await database.exercises.get(id);
    if (!existing) {
      throw new Error('Exercise not found.');
    }

    const updated: Exercise = {
      ...existing,
      name: patch.name !== undefined ? validateExerciseName(patch.name) : existing.name,
      notes: patch.notes !== undefined ? validateExerciseNotes(patch.notes) : existing.notes,
      defaultSets:
        patch.defaultSets !== undefined
          ? validateDefaultSets(patch.defaultSets)
          : existing.defaultSets,
      repRange:
        patch.repRange !== undefined
          ? validateRepRange(patch.repRange)
          : (existing.repRange ?? ''),
      weightStepKg:
        patch.weightStepKg !== undefined
          ? validateWeightStepKg(patch.weightStepKg)
          : (existing.weightStepKg ?? DEFAULT_WEIGHT_STEP_KG),
      updatedAt: new Date().toISOString(),
    };

    await database.exercises.put(updated);
    return updated;
  });
}

export async function getExerciseUsageCount(
  exerciseId: string,
  database: WTrackDatabase = db,
): Promise<number> {
  const days = await database.splitDays.toArray();
  return days.filter((day) => day.exercises.some((item) => item.exerciseId === exerciseId)).length;
}

/**
 * Deletes an exercise and removes all references from split days within a single transaction,
 * preserving sequential exercise order on affected days.
 */
export async function deleteExercise(
  id: string,
  database: WTrackDatabase = db,
): Promise<void> {
  await database.transaction(
    'rw',
    [database.exercises, database.splitDays, database.syncDeletions],
    async () => {
      const existing = await database.exercises.get(id);
      if (!existing) {
        return;
      }

      await database.exercises.delete(id);
      await recordSyncDeletion('exercises', id, database);

      const allDays = await database.splitDays.toArray();
      const now = new Date().toISOString();

      for (const day of allDays) {
        const remaining = day.exercises.filter((item) => item.exerciseId !== id);
        if (remaining.length !== day.exercises.length) {
          const normalized = remaining
            .sort((a, b) => a.order - b.order)
            .map((item, index) => ({ ...item, order: index }));
          await database.splitDays.put({
            ...day,
            exercises: normalized,
            updatedAt: now,
          });
        }
      }
    },
  );
}
